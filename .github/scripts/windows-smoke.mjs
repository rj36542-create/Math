// Windows runtime smoke test for the built Tauri v2 binary.
// Launches math-mastery.exe, attaches to its WebView2 page over CDP (enabled only in
// the smoke build), and verifies rendering, CSS, fonts, KaTeX, the strict CSP,
// Web Audio, all three Tauri IPC commands, SQLite persistence and process longevity.
import { spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const exe = path.resolve('src-tauri/target/release/math-mastery.exe');
const dbPath = path.join(process.env.APPDATA ?? '', 'com.mathmastery.papercutout', 'math-mastery.sqlite3');
const cdp = 'http://127.0.0.1:9222';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let failed = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) {
    failed += 1;
    throw new Error(`Smoke check failed: ${name}${detail ? ` (${detail})` : ''}`);
  }
}

if (!existsSync(exe)) {
  console.error(`FAIL: missing executable ${exe}`);
  process.exit(1);
}

const startedAt = Date.now();
const child = spawn(exe, [], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
let output = '';
child.stdout.on('data', (d) => {
  output += d.toString();
});
child.stderr.on('data', (d) => {
  output += d.toString();
});
let exited = null;
child.on('exit', (code, signal) => {
  exited = { code, signal };
});

let browser;
try {
  // 1. WebView2 remote debugging endpoint comes up with the window.
  let version = null;
  for (let i = 0; i < 60 && !version; i += 1) {
    if (exited) throw new Error(`app exited early: ${JSON.stringify(exited)} output=${output.slice(-500)}`);
    try {
      const res = await fetch(`${cdp}/json/version`);
      if (res.ok) version = await res.json();
    } catch {
      /* endpoint not listening yet */
    }
    if (!version) await sleep(1000);
  }
  check('WebView2 remote debugging endpoint is reachable', Boolean(version), version?.Browser ?? '');
  check('app process is alive before attaching', exited === null);

  // 2. Attach with Playwright over CDP.
  browser = await chromium.connectOverCDP(cdp);
  let page = browser
    .contexts()
    .flatMap((context) => context.pages())
    .find((p) => /tauri\.localhost/.test(p.url()));
  for (let i = 0; i < 20 && !page; i += 1) {
    await sleep(500);
    page = browser
      .contexts()
      .flatMap((context) => context.pages())
      .find((p) => /tauri\.localhost/.test(p.url()));
  }
  check('Tauri WebView2 page attached', Boolean(page), page?.url() ?? 'no page');
  check(
    'frontend origin is tauri.localhost',
    /^https?:\/\/tauri\.localhost(\/|$)/.test(page.url()),
    page.url(),
  );

  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 300));
  });
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));

  // 3. React app renders and calls get_progress_overview before enabling START.
  await page.waitForSelector('[data-testid="start-duel"]:not([disabled])', { timeout: 30000 });
  check('desk rendered and engine overview loaded (no blank screen)', true);

  const web = await page.evaluate(async () => {
    await document.fonts.ready;
    const poster = document.querySelector('.duel-poster');
    const desk = document.querySelector('[data-testid="desk"]');
    return {
      title: document.title,
      posterBg: poster ? getComputedStyle(poster).backgroundColor : '',
      bodyBg: getComputedStyle(document.body).backgroundColor,
      deskBg: desk ? getComputedStyle(desk).backgroundColor : '',
      katex: document.querySelectorAll('.katex').length,
      fontFaces: document.fonts.size,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      width: window.innerWidth,
      cspHeader: performance.getEntriesByType('navigation').length,
    };
  });
  const bgOk = [web.posterBg, web.bodyBg, web.deskBg].includes('rgb(31, 95, 99)');
  check('bundled CSS applied (Warm Paper poster on Night Teal desk)', web.posterBg === 'rgb(241, 235, 221)' && bgOk, `${web.posterBg} / ${web.bodyBg}`);
  check('KaTeX formulas rendered on the desk', web.katex > 0, `${web.katex} formulas`);
  check('no horizontal overflow at window width', !web.overflowX, `innerWidth=${web.width}`);
  const fonts = await page.evaluate(async () => {
    try {
      const anton = await document.fonts.load('16px Anton', 'MATH MASTERY');
      const nunito = await document.fonts.load('700 16px Nunito', 'Tables 1-20');
      const title = document.querySelector('.brand-title');
      return {
        anton: anton.filter((face) => face.status === 'loaded').length,
        nunito: nunito.filter((face) => face.status === 'loaded').length,
        cssFamily: title ? getComputedStyle(title).fontFamily : '',
      };
    } catch (error) {
      return { error: String(error) };
    }
  });
  check(
    'bundled Anton + Nunito fonts load under the CSP',
    fonts.anton > 0 && fonts.nunito > 0 && /Anton/.test(fonts.cssFamily ?? ''),
    `anton=${fonts.anton} nunito=${fonts.nunito} css=${String(fonts.cssFamily ?? fonts.error).slice(0, 46)}`,
  );
  const preErrors = [...errors];
  check('no console or page errors during load', preErrors.length === 0, preErrors.slice(0, 3).join(' | '));

  // 4. Strict CSP probes: inline script and external network must both be blocked.
  const csp = await page.evaluate(async () => {
    let inlineRan = false;
    try {
      const script = document.createElement('script');
      script.textContent = 'window.__inline_probe = 1;';
      document.head.appendChild(script);
      inlineRan = window.__inline_probe === 1;
      script.remove();
    } catch {
      inlineRan = false;
    }
    let externalBlocked = false;
    try {
      await fetch('https://example.com/csp-probe-mode', { mode: 'no-cors', cache: 'no-store' });
    } catch {
      externalBlocked = true;
    }
    return { inlineRan, externalBlocked };
  });
  check('CSP blocks injected inline scripts', csp.inlineRan === false);
  check('CSP blocks external network requests', csp.externalBlocked === true);

  // 5. Web Audio works under the CSP.
  const audio = await page.evaluate(async () => {
    try {
      const Ctor = window.AudioContext;
      if (!Ctor) return 'no AudioContext';
      const ctx = new Ctor();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.03);
      const state = ctx.state;
      await ctx.close();
      return `ok (${state})`;
    } catch (error) {
      return `error: ${String(error)}`;
    }
  });
  check('Web Audio synthesizer runs under the CSP', String(audio).startsWith('ok'), String(audio));

  // 6. All three Tauri IPC commands reach Rust + SQLite.
  const ipc = await page.evaluate(async () => {
    const invoke = window.__TAURI_INTERNALS__?.invoke;
    if (typeof invoke !== 'function') return { error: 'window.__TAURI_INTERNALS__.invoke is missing' };
    try {
      const overview = await invoke('get_progress_overview');
      const session = await invoke('get_daily_session', { durationMins: 10, filterPart: null });
      const first = session.cards?.[0];
      const answer = await invoke('submit_answer', { cardId: first.cardId, isCorrect: true, responseMs: 1200 });
      return {
        parts: overview.parts?.length,
        totalCards: overview.totalCards,
        cards: session.cards?.length,
        targetCount: session.targetCount,
        state: answer.state,
        stability: answer.stability,
        intervalDays: answer.intervalDays,
        mastered: answer.mastered,
      };
    } catch (error) {
      return { error: String(error) };
    }
  });
  check('IPC get_progress_overview returns 4 parts and 663 cards', ipc.parts === 4 && ipc.totalCards === 663, JSON.stringify(ipc));
  check('IPC get_daily_session returns a 24-card 10-minute duel', ipc.cards === 24 && ipc.targetCount === 24, `cards=${ipc.cards} targetCount=${ipc.targetCount}`);
  check(
    'IPC submit_answer persists FSRS-7 scheduling to SQLite',
    typeof ipc.stability === 'number' && ipc.stability > 0 && typeof ipc.intervalDays === 'number',
    `state=${ipc.state} stability=${ipc.stability} intervalDays=${ipc.intervalDays}`,
  );

  // 7. Real UI start: clicking START DAILY DUEL loads a live card through IPC.
  await page.locator('[data-testid="start-duel"]').click();
  await page.waitForSelector('[data-testid="game-card"]', { timeout: 15000 });
  const live = await page.evaluate(() => ({
    cardId: document.querySelector('[data-testid="game-card"]')?.getAttribute('data-card-id') ?? '',
    katex: document.querySelectorAll('.katex').length,
    error: Boolean(document.querySelector('[role="alert"]')),
  }));
  check('START DAILY DUEL renders a live gameplay card', Boolean(live.cardId) && !live.error, `card=${live.cardId}`);
  check('gameplay card shows KaTeX', live.katex > 0, `${live.katex} formulas`);
  await page.locator('[data-testid="exit-session"]').click();
  await page.waitForSelector('[data-testid="start-duel"]:not([disabled])', { timeout: 10000 });

  // 8. SQLite file exists on disk.
  const dbOk = existsSync(dbPath) && statSync(dbPath).size > 0;
  check('SQLite database exists in the app data folder', dbOk, dbPath);

  // 9. Stay alive for at least 10 seconds total.
  const elapsed = Date.now() - startedAt;
  if (elapsed < 11000) await sleep(11000 - elapsed);
  check('process stays alive for 10+ seconds', exited === null, `alive ${Math.round((Date.now() - startedAt) / 1000)}s`);

  // 10. Only the deliberate CSP probe messages may appear in the error list.
  const unexpected = errors.filter((line) => !/Refused to|Content Security Policy|example\.com|csp-probe/i.test(line));
  check('no unexpected console or page errors', unexpected.length === 0, unexpected.slice(0, 3).join(' | '));

  console.log(`\nWINDOWS RUNTIME SMOKE TEST PASSED (${failed} failures)`);
} catch (error) {
  console.error(`\nWINDOWS RUNTIME SMOKE TEST FAILED: ${error instanceof Error ? error.message : String(error)}`);
  if (output.trim()) console.error(`--- app output ---\n${output.slice(-1500)}`);
  process.exitCode = 1;
} finally {
  try {
    await browser?.close();
  } catch {
    /* ignore */
  }
  if (exited === null) {
    child.kill();
    await sleep(800);
  }
}
