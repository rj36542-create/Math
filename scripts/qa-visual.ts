import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { CARD_BY_ID } from '../src/curriculum/index';
import type { BlitzPadCard, Card, ForgeCard, SlicerCard } from '../src/curriculum/types';
import { shuffledTiles } from '../src/engine/gameUtils';

/**
 * Automated QA & Playwright Visual Verification Gate.
 *
 * Boots the production preview, plays real interactions (wrong + right answers,
 * 3-turn miss re-queue, mandatory Victory Lap), asserts zero console/page
 * errors and zero horizontal overflow, and writes the required screenshots to
 * qa_screenshots/.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'qa_screenshots');
const BASE = process.env.QA_BASE_URL ?? 'http://localhost:4173';
const DESKTOP = { width: 1280, height: 720 } as const;
const MOBILE = { width: 390, height: 844 } as const;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function assert(cond: unknown, message: string): asserts cond {
  if (!cond) {
    throw new Error(`QA ASSERTION FAILED: ${message}`);
  }
  console.log(`  ok  ${message}`);
}

function ping(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1200, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function ensurePreview(): Promise<ChildProcess | null> {
  if (await ping(BASE)) {
    console.log(`Reusing preview server at ${BASE}`);
    return null;
  }
  if (!existsSync(path.join(ROOT, 'dist', 'index.html'))) {
    throw new Error('dist/index.html is missing — run `npm run build` before `npm run qa:visual`.');
  }
  console.log('Starting vite preview on port 4173…');
  const child = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--port', '4173', '--strictPort'],
    { cwd: ROOT, stdio: 'ignore' },
  );
  for (let i = 0; i < 48; i += 1) {
    await sleep(250);
    if (await ping(BASE)) return child;
  }
  child.kill();
  throw new Error('Preview server did not come up on port 4173.');
}

// ---------------------------------------------------------------------------
// Page helpers
// ---------------------------------------------------------------------------
function trackErrors(page: Page, errors: string[], label: string): void {
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[${label}] console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    errors.push(`[${label}] pageerror: ${err.message}`);
  });
}

async function settle(page: Page, ms = 380): Promise<void> {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await sleep(ms);
}

async function assertNoHorizontalOverflow(page: Page, label: string): Promise<void> {
  const m = await page.evaluate(() => ({
    docScroll: document.documentElement.scrollWidth,
    bodyScroll: document.body.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  assert(
    m.docScroll <= m.client && m.bodyScroll <= m.client,
    `zero horizontal overflow · ${label} (scrollWidth ${Math.max(m.docScroll, m.bodyScroll)} ≤ ${m.client})`,
  );
}

/** Checks every visible button/input/card stays inside the viewport and every button is ≥ 44×44. */
async function assertLayout(page: Page, label: string): Promise<void> {
  const issues = await page.evaluate(() => {
    const out: string[] = [];
    const vw = window.innerWidth;
    const selector = 'button, input, [data-testid="game-card"], .taped-card, .folder, .stat-chip';
    document.querySelectorAll(selector).forEach((el) => {
      const he = el as HTMLElement;
      const rect = he.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const cs = getComputedStyle(he);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      // Controls inside a dedicated horizontal scroller (chapter tabs) may sit off-screen by design.
      let inScroller = false;
      let anc = he.parentElement;
      while (anc && anc !== document.body) {
        const ox = getComputedStyle(anc).overflowX;
        if (ox === 'auto' || ox === 'scroll') {
          inScroller = true;
          break;
        }
        anc = anc.parentElement;
      }
      if (!inScroller && (rect.left < -1 || rect.right > vw + 1)) {
        out.push(`overflow-x <${he.tagName.toLowerCase()} class="${he.className}"> ${Math.round(rect.left)}..${Math.round(rect.right)} vw=${vw}`);
      }
      if (he.tagName === 'BUTTON' && (rect.width < 44 || rect.height < 44)) {
        out.push(
          `tap target ${Math.round(rect.width)}x${Math.round(rect.height)}: "${(he.textContent ?? '').trim().slice(0, 28)}"`,
        );
      }
    });
    document.querySelectorAll('.katex-display, .diagram-frame, .prompt-math, .feedback-answer-math').forEach((node) => {
      let ancestor = node.parentElement;
      let inScroller = false;
      while (ancestor) {
        const ox = getComputedStyle(ancestor).overflowX;
        if (ox === 'auto' || ox === 'scroll') {
          inScroller = true;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      if (inScroller) return;
      const r = node.getBoundingClientRect();
      if (r.width === 0) return;
      if (r.left < -1 || r.right > vw + 1) {
        out.push(`math/diagram overflow <${node.className}> ${Math.round(r.left)}..${Math.round(r.right)} vw=${vw}`);
      }
    });
    return out;
  });
  assert(issues.length === 0, `layout + 44px tap targets · ${label}${issues.length ? ` → ${issues.slice(0, 6).join(' | ')}` : ''}`);
}

/** Fails if any raw LaTeX command or `$…$` leaks into visible text. */
async function assertNoRawLatex(page: Page, label: string): Promise<void> {
  const text = await page.evaluate(() => {
    const clone = document.body.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('.katex-mathml, script, style').forEach((n) => n.remove());
    return clone.textContent ?? '';
  });
  const raw = /\\[A-Za-z]+|\$[^$\n]{2,}\$/.exec(text);
  assert(raw === null, `no raw LaTeX in UI text · ${label}${raw ? ` (found "${raw[0]}")` : ''}`);
}

async function assertKatexPresent(page: Page, label: string, minCount = 1): Promise<void> {
  const count = await page.locator('.katex').count();
  assert(count >= minCount, `KaTeX rendered ${count} formula(s) · ${label}`);
}

interface ShotLog {
  name: string;
  viewport: string;
}

async function takeShot(page: Page, shots: ShotLog[], name: string, label: string, fullPage = false): Promise<void> {
  await page.mouse.move(3, 3);
  await settle(page, 320);
  await assertNoHorizontalOverflow(page, `screenshot ${name} (${label})`);
  await page.screenshot({ path: path.join(SHOTS, name), fullPage, animations: 'disabled' });
  shots.push({ name, viewport: label });
  console.log(`  shot ${name} (${label}${fullPage ? ', full page' : ''})`);
}

// ---------------------------------------------------------------------------
// Card answering
// ---------------------------------------------------------------------------
function wrongPadValue(card: BlitzPadCard): string {
  const tolerance = card.tolerance ?? 0;
  let candidate = Math.round(card.acceptNumbers[0] ?? 0) + 7;
  let guard = 0;
  while (card.acceptNumbers.some((a) => Math.abs(candidate - a) <= tolerance + 1e-9) && guard < 50) {
    candidate += 7;
    guard += 1;
  }
  return String(candidate);
}

async function playCard(page: Page, card: Card, correct: boolean): Promise<void> {
  if (card.game === 'blitz') {
    if (card.mode === 'pad') {
      const raw = correct ? String(card.acceptNumbers[0]) : wrongPadValue(card);
      assert(card.acceptNumbers.length > 0 && Number.isFinite(card.acceptNumbers[0]), `pad card ${card.id} has a numeric answer`);
      await page.locator('[data-testid="answer-input"]').fill(raw);
      await page.locator('[data-testid="pad-stamp"]').click();
    } else {
      const index = correct ? card.answerIndex : (card.answerIndex + 1) % card.choices.length;
      await page.locator(`[data-testid="choice-${index}"]`).click();
    }
  } else if (card.game === 'forge') {
    const forgeCard: ForgeCard = card;
    const tileLatex = await page.$$eval('[data-testid="forge-tiles"] [data-tile-index]', (els) =>
      els.map((el) => el.getAttribute('data-latex') ?? ''),
    );
    const expected = shuffledTiles(forgeCard);
    assert(
      JSON.stringify(tileLatex) === JSON.stringify(expected),
      `forge tiles for ${card.id} match deterministic shuffledTiles() order`,
    );
    const used = new Set<number>();
    const clicks: number[] = [];
    if (correct) {
      forgeCard.slots.forEach((slotValue, i) => {
        const idx = tileLatex.findIndex((t, ti) => !used.has(ti) && t === slotValue);
        if (idx === -1) throw new Error(`forge ${card.id}: tile for slot ${i} missing`);
        used.add(idx);
        clicks.push(idx);
      });
    } else {
      const wrongIdx = tileLatex.findIndex((t) => t !== forgeCard.slots[0]);
      if (wrongIdx === -1) throw new Error(`forge ${card.id}: no wrong tile available`);
      used.add(wrongIdx);
      clicks.push(wrongIdx);
      for (let slotIndex = 1; slotIndex < forgeCard.slots.length; slotIndex += 1) {
        const value = forgeCard.slots[slotIndex] ?? '';
        const idx = tileLatex.findIndex((t, ti) => !used.has(ti) && t === value);
        if (idx === -1) throw new Error(`forge ${card.id}: tile for slot ${slotIndex} missing`);
        used.add(idx);
        clicks.push(idx);
      }
    }
    for (const idx of clicks) {
      await page.locator(`[data-testid="forge-tile-${idx}"]`).click();
    }
  } else {
    const slicerCard: SlicerCard = card;
    const bucketCount = (slicerCard.bucketsLatex ?? slicerCard.buckets).length;
    const index = correct ? slicerCard.answerIndex : (slicerCard.answerIndex + 1) % bucketCount;
    await page.locator(`[data-testid="bucket-${index}"]`).click();
  }
  await page.waitForSelector('[data-testid="feedback"]');
}

type StopKind = 'card' | 'lap' | 'summary';

async function waitForTurnOrStop(page: Page): Promise<StopKind> {
  await page.waitForFunction(
    () =>
      Boolean(
        document.querySelector(
          '[data-testid="game-card"], [data-testid="lap-intro"], [data-testid="summary-screen"]',
        ),
      ),
    undefined,
    { timeout: 20000 },
  );
  if ((await page.locator('[data-testid="lap-intro"]').count()) > 0) return 'lap';
  if ((await page.locator('[data-testid="summary-screen"]').count()) > 0) return 'summary';
  return 'card';
}

async function readCurrentCardId(page: Page): Promise<string> {
  const id = await page.locator('[data-testid="game-card"]').getAttribute('data-card-id');
  if (!id) throw new Error('game-card is missing data-card-id');
  return id;
}

async function verifyFeedback(page: Page, card: Card, correct: boolean): Promise<void> {
  const feedback = page.locator('[data-testid="feedback"]');
  const result = await feedback.getAttribute('data-result');
  const stamp = (await page.locator('[data-testid="result-stamp"]').innerText()).trim();
  if (correct) {
    assert(result === 'correct' && stamp.includes('CORRECT'), `${card.id}: CORRECT stamp shown`);
  } else {
    assert(result === 'miss' && stamp.includes('MISS'), `${card.id}: red MISS stamp shown`);
    const text = await feedback.innerText();
    const normalized = text.replace(/\s+/g, ' ');
    assert(
      normalized.includes(card.shortcut.replace(/\s+/g, ' ')),
      `${card.id}: memory shortcut revealed instantly on the miss`,
    );
    assert(normalized.includes('Queued again in 3 turns'), `${card.id}: 3-turn re-queue note shown`);
  }
  const mathNodes = await page.locator('[data-testid="feedback"] .feedback-answer .katex').count();
  const plainNodes = await page.locator('[data-testid="feedback"] .feedback-answer-plain').count();
  assert(mathNodes + plainNodes > 0, `${card.id}: exact answer shown (KaTeX or paper label)`);
}

async function advanceFromFeedback(page: Page): Promise<void> {
  await page.locator('[data-testid="next-btn"]').click();
  await page.waitForSelector('[data-testid="feedback"]', { state: 'detached', timeout: 10000 });
}

// ---------------------------------------------------------------------------
// Phone flow: Home · folder picker · Book chapters · Drill · HINT sheet
// ---------------------------------------------------------------------------
function flat(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

interface PhonePlan {
  viewport: { width: number; height: number };
  label: string;
  tag: string;
  shots: ShotLog[];
  errors: string[];
  shotHome: string;
  shotChapters: string;
  shotFractions?: string;
  shotPrimes?: string;
  shot3d: string;
  shotDrill: string;
  shotHint: string;
  shotFolder?: string;
}

async function assertContained(page: Page, parentSel: string, childSel: string, label: string): Promise<void> {
  const bad = await page.evaluate(
    ({ parentSel: ps, childSel: cs }) => {
      const out: string[] = [];
      document.querySelectorAll(ps).forEach((parent, pi) => {
        const pr = parent.getBoundingClientRect();
        parent.querySelectorAll(cs).forEach((child) => {
          const cr = child.getBoundingClientRect();
          if (cr.width === 0) return;
          if (cr.right > pr.right + 1 || cr.left < pr.left - 1) {
            out.push(`#${pi} ${Math.round(cr.left)}..${Math.round(cr.right)} outside ${Math.round(pr.left)}..${Math.round(pr.right)} (${(child.textContent ?? '').trim().slice(0, 18)})`);
          }
        });
      });
      return out;
    },
    { parentSel, childSel },
  );
  assert(bad.length === 0, `${label}${bad.length ? ` → ${bad.slice(0, 4).join(' | ')}` : ''}`);
}

async function expectChapter(page: Page, id: string, title: string, count: number, label: string): Promise<void> {
  const tab = page.locator(`[data-testid="chapter-${id}"]`);
  await tab.scrollIntoViewIfNeeded();
  await tab.click();
  await sleep(160);
  const cnt = flat(await page.locator('[data-testid="reference-count"]').innerText());
  assert(cnt === `${count} entries`, `${label}: ${title} shows ${count} entries (got "${cnt}")`);
  assert((await tab.getAttribute('aria-pressed')) === 'true', `${label}: ${title} tab is active`);
}

async function verifyPhone(browser: Browser, plan: PhonePlan): Promise<void> {
  const { viewport: vp, label, tag } = plan;
  console.log(`\n[phone ${label}] Home · folder picker · Book · Drill · HINT`);
  const ctx: BrowserContext = await browser.newContext({ viewport: vp });
  const page: Page = await ctx.newPage();
  trackErrors(page, plan.errors, tag);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="start-duel"]:not([disabled])');
  await settle(page, 420);

  // ---------- Home: 8 durations 10m–200m + safe area ----------
  assert((await page.locator('button[data-testid^="duration-"]').count()) === 8, `${tag}: eight duration pills on Home`);
  for (const [mins, cards] of [[10, 24], [20, 48], [30, 72], [60, 144], [90, 216], [120, 288], [150, 360], [200, 480]] as const) {
    const pill = page.locator(`[data-testid="duration-${mins}"]`);
    const t = flat(await pill.innerText());
    assert(t.includes(`${mins}m`) && t.includes(`${cards} cards`), `${tag}: pill ${mins}m shows ${cards} cards ("${t}")`);
    const box = await pill.boundingBox();
    assert(
      box !== null && box.x >= -1 && box.x + box.width <= vp.width + 1 && box.height >= 48,
      `${tag}: ${mins}m pill fits width and is ≥48px tall (${Math.round(box?.width ?? 0)}×${Math.round(box?.height ?? 0)})`,
    );
  }
  await page.locator('[data-testid="duration-200"]').click();
  const bigSummary = flat(await page.locator('[data-testid="duration-summary"]').innerText()).toLowerCase();
  assert(bigSummary.includes('200m') && bigSummary.includes('480 cards'), `${tag}: Home summary shows 200m → 480 cards ("${bigSummary}")`);
  const homePad = await page.evaluate(() => ({
    desk: parseFloat(getComputedStyle(document.querySelector('.desk')!).paddingTop),
    headerTop: document.querySelector('.desk-header')?.getBoundingClientRect().top ?? -1,
  }));
  assert(homePad.desk >= 16 && homePad.headerTop >= 16, `${tag}: Home honours the top safe area (${homePad.desk}px pad, header top ${Math.round(homePad.headerTop)}px)`);
  await assertNoHorizontalOverflow(page, `${tag} home`);
  await assertLayout(page, `${tag} home`);
  await assertNoRawLatex(page, `${tag} home`);
  await takeShot(page, plan.shots, plan.shotHome, label, true);
  await page.locator('[data-testid="duration-10"]').click();

  // ---------- Folder picker: choose 200m, start, then Android back ----------
  await page.locator('[data-testid="folder-0"]').click();
  await page.waitForSelector('[data-testid="folder-sheet"]');
  assert((await page.locator('[data-testid="folder-sheet"] [data-testid^="folder-duration-"]').count()) === 8, `${tag}: folder picker offers all eight durations`);
  await page.locator('[data-testid="folder-duration-200"]').click();
  const folderSummary = flat(await page.locator('[data-testid="folder-summary"]').innerText()).toLowerCase();
  assert(folderSummary.includes('200 minutes') && folderSummary.includes('480 cards'), `${tag}: folder picker previews 200 minutes → 480 cards ("${folderSummary}")`);
  if (plan.shotFolder) await takeShot(page, plan.shots, plan.shotFolder, label);
  await page.locator('[data-testid="folder-start"]').click();
  await page.waitForSelector('[data-testid="game-card"]');
  await page.waitForSelector('[data-testid="progress-count"]');
  const folderProgress = flat(await page.locator('[data-testid="progress-count"]').innerText());
  assert(folderProgress.endsWith('/ 480'), `${tag}: 200-minute folder session plans 480 cards (progress "${folderProgress}")`);
  const sessionPad = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.session-screen')!).paddingTop));
  assert(sessionPad >= 16, `${tag}: Drill honours the top safe area (${sessionPad}px)`);
  await page.evaluate(() => window.history.back());
  await page.waitForSelector('[data-testid="start-duel"]:not([disabled])');
  assert(true, `${tag}: Android back closes the 200m folder session and returns to the desk`);
  await page.locator('[data-testid="duration-10"]').click();

  // ---------- Book: chapters, rich entries, zero clipping ----------
  await page.locator('[data-testid="open-reference"]').click();
  await page.waitForSelector('[data-testid="reference-drawer"]');
  await page.waitForSelector('[data-testid="ref-section-t1-prime-list"]');
  await settle(page, 300);
  const allCount = flat(await page.locator('[data-testid="reference-count"]').innerText());
  assert(allCount === '161 entries', `${tag}: Book shows 161 entries in All / Search (got "${allCount}")`);
  const tabCount = await page.locator('[data-testid="chapter-tabs"] [data-testid^="chapter-"]').count();
  assert(tabCount === 11, `${tag}: Book has 11 chapter tabs (got ${tabCount})`);
  const tabText = flat(await page.locator('[data-testid="chapter-tabs"]').innerText());
  for (const expected of [
    'All / Search 161',
    'Tables 1–20 20',
    'Number Systems 23',
    'Fractions & % 13',
    'Squares, Cubes & Roots 11',
    'Exponents & Powers 9',
    'Algebra & Identities 15',
    'Ratios & Proportions 6',
    'Profit/Loss & SI/CI 11',
    'Geometry & 3D Solids 36',
    'Statistics & Set Theory 17',
  ]) {
    assert(tabText.includes(expected), `${tag}: chapter tab shows "${expected}"`);
  }
  const bookTop = await page.evaluate(() => {
    const input = document.querySelector('[data-testid="reference-search"]')!.getBoundingClientRect();
    const badge = document.querySelector('[data-testid="reference-count"]')!.getBoundingClientRect();
    return {
      titleTop: document.querySelector('.drawer-title')?.getBoundingClientRect().top ?? -1,
      overlap: input.right > badge.left + 1,
      inputInside: input.right <= window.innerWidth,
      badgeInside: badge.right <= window.innerWidth,
    };
  });
  assert(bookTop.titleTop >= 12, `${tag}: Book title clears the status-bar safe area (top ${Math.round(bookTop.titleTop)}px)`);
  assert(!bookTop.overlap && bookTop.inputInside && bookTop.badgeInside, `${tag}: Book search input and entry count badge never overlap`);
  await assertNoHorizontalOverflow(page, `${tag} book all`);
  await assertLayout(page, `${tag} book all`);
  await assertNoRawLatex(page, `${tag} book all`);
  await takeShot(page, plan.shots, plan.shotChapters, label);

  await expectChapter(page, 'fractions', 'Fractions & %', 13, tag);
  assert((await page.locator('.ref-cell-grid').count()) >= 1, `${tag}: Fractions chapter renders the fraction-decimal-% table grid`);
  await assertContained(page, '.ref-cell-grid', '.ref-cell', `${tag}: fraction table cells stay inside the grid`);
  const gridFit = await page.evaluate(() =>
    [...document.querySelectorAll('.ref-cell-grid')].every((g) => {
      const box = g.getBoundingClientRect();
      return box.right <= window.innerWidth + 1 && box.left >= -1 && (g as HTMLElement).scrollWidth <= (g as HTMLElement).clientWidth + 1;
    }),
  );
  assert(gridFit, `${tag}: fraction table grid fits inside the phone width with zero clipping`);
  await assertNoHorizontalOverflow(page, `${tag} book fractions`);
  await assertNoRawLatex(page, `${tag} book fractions`);
  if (plan.shotFractions) await takeShot(page, plan.shots, plan.shotFractions, label);

  await expectChapter(page, 'number-systems', 'Number Systems', 23, tag);
  const primeSection = page.locator('[data-testid="ref-section-t1-prime-list"]');
  await primeSection.scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const body = document.querySelector('.drawer-body')! as HTMLElement;
    const head = document.querySelector('.drawer-top')!.getBoundingClientRect().height;
    const sec = document.querySelector('[data-testid="ref-section-t1-prime-list"]')!;
    body.scrollTop += sec.getBoundingClientRect().top - head - 8;
  });
  await settle(page, 200);
  assert((await primeSection.locator('.ref-pill').count()) === 25, `${tag}: All 25 Primes renders 25 pills`);
  await assertContained(page, '.ref-pills', '.ref-pill', `${tag}: prime pills stay inside their box`);
  const primeRows = await page.evaluate(() => {
    const pills = [...document.querySelectorAll('[data-testid="ref-section-t1-prime-list"] .ref-pill')];
    const tops = new Set(pills.map((p) => Math.round(p.getBoundingClientRect().top)));
    const container = document.querySelector('[data-testid="ref-section-t1-prime-list"] .ref-pills')! as HTMLElement;
    const box = container.getBoundingClientRect();
    return { rows: tops.size, scrollOk: container.scrollWidth <= container.clientWidth + 1 && box.right <= window.innerWidth + 1 && box.left >= -1 };
  });
  assert(primeRows.rows >= 2 && primeRows.scrollOk, `${tag}: prime pills wrap across ${primeRows.rows} rows with no sideways scroll`);
  await assertNoHorizontalOverflow(page, `${tag} book primes`);
  if (plan.shotPrimes) await takeShot(page, plan.shots, plan.shotPrimes, label);

  await expectChapter(page, 'geometry', 'Geometry & 3D Solids', 36, tag);
  const solids = page.locator('[data-testid="ref-section-t10-3d"]');
  await solids.scrollIntoViewIfNeeded();
  await settle(page, 200);
  const solidChecks = await page.evaluate(() => {
    const section = document.querySelector('[data-testid="ref-section-t10-3d"]')! as HTMLElement;
    const sr = section.getBoundingClientRect();
    const formulas = [...section.querySelectorAll('.ref-formulas')].map((f) => ({
      n: f.children.length,
      tops: [...f.children].map((c) => Math.round(c.getBoundingClientRect().top)),
      right: f.getBoundingClientRect().right,
    }));
    const blocks = [...section.querySelectorAll('.ref-latex')].map((b) => b.getBoundingClientRect().right);
    return {
      scrollOk: section.scrollWidth <= section.clientWidth + 1,
      inViewport: sr.right <= window.innerWidth + 1 && sr.left >= -1,
      multi: formulas.some((f) => f.n >= 2 && new Set(f.tops).size === f.n),
      formulasFit: formulas.every((f) => f.right <= sr.right + 1),
      blocksFit: blocks.every((r) => r <= sr.right + 1),
    };
  });
  assert(solidChecks.scrollOk && solidChecks.inViewport && solidChecks.blocksFit && solidChecks.formulasFit, `${tag}: 3D Solids cards and formulas stay inside their paper card`);
  assert(solidChecks.multi, `${tag}: multi-formula 3D entries stack vertically instead of crowding one line`);
  await assertNoHorizontalOverflow(page, `${tag} book 3d`);
  await assertNoRawLatex(page, `${tag} book 3d`);
  await takeShot(page, plan.shots, plan.shot3d, label);

  await page.locator('[data-testid="reference-search"]').fill('cone');
  await sleep(180);
  const searchCount = flat(await page.locator('[data-testid="reference-count"]').innerText());
  assert(!searchCount.startsWith('0 ') && !searchCount.startsWith('0 of'), `${tag}: Book search finds "cone" (${searchCount})`);
  assert((await page.locator('[data-testid="ref-section-t10-3d"]').count()) === 1, `${tag}: Book search across chapters surfaces the 3D Solids section`);
  await assertNoHorizontalOverflow(page, `${tag} book search`);
  await page.locator('[data-testid="reference-search"]').fill('');
  await expectChapter(page, 'all', 'All / Search', 161, tag);
  await page.evaluate(() => window.history.back());
  await page.waitForSelector('[data-testid="reference-drawer"]', { state: 'detached' });
  assert(true, `${tag}: Android back closes the Book and returns to the desk`);

  // ---------- Drill: HINT button, paused timers, step-by-step sheet ----------
  await page.locator('[data-testid="start-duel"]').click();
  await page.waitForSelector('[data-testid="game-card"]');
  await page.waitForSelector('[data-testid="hint-btn"]');
  await page.waitForSelector('[data-testid="pad-stamp"], .choice-tile, .forge-tile, .bucket-btn');
  await settle(page, 420);
  const drill = await page.evaluate(() => {
    const vh = window.innerHeight;
    const card = document.querySelector('[data-testid="game-card"]')!.getBoundingClientRect();
    const hint = document.querySelector('[data-testid="hint-btn"]')!.getBoundingClientRect();
    const primary = document.querySelector('[data-testid="pad-stamp"], .choice-tile, .forge-tile, .bucket-btn')!.getBoundingClientRect();
    return { cardBottom: card.bottom, cardTop: card.top, hintTop: hint.top, hintBottom: hint.bottom, hintH: hint.height, hintLeft: hint.left, hintRight: hint.right, primaryBottom: primary.bottom, vh };
  });
  assert(drill.cardTop >= 0 && drill.cardBottom <= drill.vh + 1, `${tag}: gameplay card fills the screen without dropping past the bottom (${Math.round(drill.cardBottom)} ≤ ${drill.vh})`);
  assert(drill.hintH >= 48 && drill.hintTop >= 0 && drill.hintBottom <= drill.vh, `${tag}: HINT button visible and ≥48px inside the viewport (h ${Math.round(drill.hintH)}px)`);
  assert(drill.hintLeft >= 0 && drill.hintRight <= vp.width + 1, `${tag}: HINT button stays inside the phone width`);
  assert(drill.primaryBottom <= drill.hintTop + 1, `${tag}: answer zone sits above the HINT bar with no overlap`);
  await assertNoHorizontalOverflow(page, `${tag} drill`);
  await assertLayout(page, `${tag} drill`);
  await assertNoRawLatex(page, `${tag} drill`);
  await takeShot(page, plan.shots, plan.shotDrill, label);

  const cardBefore = await readCurrentCardId(page);
  await page.locator('[data-testid="hint-btn"]').click();
  await page.waitForSelector('[data-testid="hint-sheet"]');
  await settle(page, 320);
  assert((await page.locator('[data-testid="session-paused"]').innerText()).trim() === 'PAUSED', `${tag}: session clock shows PAUSED while hint is open`);
  assert((await page.locator('[data-testid="hint-timer-paused"]').innerText()).trim() === 'PAUSED', `${tag}: hint sheet shows a PAUSED chip`);
  assert((await page.locator('[data-testid="turn-clock-label"]').innerText()).trim() === 'PAUSED', `${tag}: per-card timer shows PAUSED while hint is open`);
  const hintInfo = await page.evaluate(() => {
    const sheet = document.querySelector('[data-testid="hint-sheet"]')!.querySelector('.hint-sheet')! as HTMLElement;
    const sr = sheet.getBoundingClientRect();
    const blocks = [...sheet.querySelectorAll('.hint-block')];
    const methodSteps = blocks[1] ? blocks[1].querySelectorAll('.hint-steps li').length : 0;
    const solutionSteps = sheet.querySelectorAll('.hint-steps--solution li').length;
    const answer = sheet.querySelector('[data-testid="hint-final-answer"]')!;
    const scroll = sheet.querySelector('.hint-scroll')! as HTMLElement;
    const actions = [...sheet.querySelectorAll('.hint-actions .paper-btn')].map((b) => b.getBoundingClientRect());
    return {
      blocks: blocks.length,
      methodSteps,
      solutionSteps,
      answerText: (answer.textContent ?? '').trim(),
      answerMath: answer.querySelectorAll('.katex').length,
      ruleMath: sheet.querySelectorAll('.hint-rule-math .katex').length,
      sheetTop: sr.top,
      sheetBottom: sr.bottom,
      sheetLeft: sr.left,
      sheetRight: sr.right,
      scrollable: getComputedStyle(scroll).overflowY,
      actionsInside: actions.length === 2 && actions.every((a) => a.top >= 0 && a.bottom <= window.innerHeight + 1 && a.left >= 0 && a.right <= window.innerWidth + 1 && a.height >= 48),
      vw: window.innerWidth,
      vh: window.innerHeight,
    };
  });
  assert(hintInfo.blocks >= 3, `${tag}: hint shows rule, method and worked-solution blocks (${hintInfo.blocks})`);
  assert(hintInfo.ruleMath >= 1, `${tag}: hint shows the rule/concept formula`);
  assert(hintInfo.methodSteps >= 3, `${tag}: hint lists a numbered step-by-step method (${hintInfo.methodSteps} steps)`);
  assert(hintInfo.solutionSteps >= 2, `${tag}: hint walks the full solution for this question (${hintInfo.solutionSteps} steps)`);
  assert(hintInfo.answerText.length > 0 || hintInfo.answerMath > 0, `${tag}: hint highlights the exact final answer ("${hintInfo.answerText.slice(0, 30)}")`);
  assert(hintInfo.sheetTop >= 0 && hintInfo.sheetBottom <= hintInfo.vh + 1 && hintInfo.sheetLeft >= -1 && hintInfo.sheetRight <= hintInfo.vw + 1, `${tag}: hint sheet fits inside the viewport (${Math.round(hintInfo.sheetTop)}..${Math.round(hintInfo.sheetBottom)} of ${hintInfo.vh})`);
  assert(hintInfo.actionsInside, `${tag}: TRY ANSWERING and GOT IT — NEXT CARD buttons stay inside the viewport`);
  assert(hintInfo.scrollable === 'auto' || hintInfo.scrollable === 'scroll', `${tag}: hint body is scrollable`);

  const clockA = flat(await page.locator('.session-clock').innerText());
  const turnA = flat(await page.locator('[data-testid="turn-clock-label"]').innerText());
  const turnW1 = await page.locator('.turn-timer-fill').evaluate((el) => (el as HTMLElement).style.width);
  await sleep(1400);
  const clockB = flat(await page.locator('.session-clock').innerText());
  const turnB = flat(await page.locator('[data-testid="turn-clock-label"]').innerText());
  const turnW2 = await page.locator('.turn-timer-fill').evaluate((el) => (el as HTMLElement).style.width);
  assert(clockA === clockB && turnA === 'PAUSED' && turnB === 'PAUSED' && turnW1 === turnW2, `${tag}: session clock and per-card countdown freeze while hint is open (clock stayed "${clockA}", bar ${turnW1})`);
  await assertNoHorizontalOverflow(page, `${tag} hint open`);
  await assertNoRawLatex(page, `${tag} hint open`);
  await takeShot(page, plan.shots, plan.shotHint, label);

  await page.locator('[data-testid="hint-try"]').click();
  await page.waitForSelector('[data-testid="hint-sheet"]', { state: 'detached' });
  assert((await page.locator('[data-testid="session-paused"]').count()) === 0, `${tag}: TRY ANSWERING closes the hint and clears PAUSED`);
  await sleep(1500);
  const clockC = flat(await page.locator('.session-clock').innerText());
  const turnC = flat(await page.locator('[data-testid="turn-clock-label"]').innerText());
  assert(/\d+s/.test(turnC), `${tag}: per-card timer resumes after TRY ANSWERING ("${turnC}")`);
  assert(clockC !== clockA, `${tag}: session clock resumes after TRY ANSWERING ("${clockA}" → "${clockC}")`);

  await page.locator('[data-testid="hint-btn"]').click();
  await page.waitForSelector('[data-testid="hint-sheet"]');
  await page.locator('[data-testid="hint-next"]').click();
  await page.waitForSelector('[data-testid="hint-sheet"]', { state: 'detached' });
  await page.waitForFunction((prev) => document.querySelector('[data-testid="game-card"]')?.getAttribute('data-card-id') !== prev, cardBefore, { timeout: 8000 });
  const cardAfter = await readCurrentCardId(page);
  assert(cardAfter !== cardBefore, `${tag}: GOT IT — NEXT CARD advances straight to the next card (${cardBefore} → ${cardAfter})`);
  assert((await page.locator('[data-testid="hint-btn"]').count()) === 1, `${tag}: the next card also has its own unlimited HINT button`);
  await assertNoHorizontalOverflow(page, `${tag} post-hint`);

  // The skipped card should return for a spaced re-check 4 turns later.
  let recheckAt = -1;
  for (let i = 1; i <= 4; i += 1) {
    const idNow = await readCurrentCardId(page);
    if (idNow === cardBefore) {
      recheckAt = i;
      break;
    }
    const c = CARD_BY_ID.get(idNow);
    assert(c !== undefined, `${tag}: re-check turn card ${idNow} exists in the curriculum`);
    await playCard(page, c!, true);
    await advanceFromFeedback(page);
  }
  if (recheckAt === -1 && (await readCurrentCardId(page)) === cardBefore) recheckAt = 5;
  assert(recheckAt >= 3 && recheckAt <= 5, `${tag}: hint-skipped card returns for a spaced re-check ${recheckAt} turns later`);

  await page.locator('[data-testid="exit-session"]').click();
  await page.waitForSelector('[data-testid="start-duel"]:not([disabled])');
  await ctx.close();
}

// ---------------------------------------------------------------------------
// Main QA flow
// ---------------------------------------------------------------------------
async function main(): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  const shots: ShotLog[] = [];
  const errors: string[] = [];
  const server = await ensurePreview();
  let browser: Browser | null = null;

  try {
    browser = await chromium.launch({ args: ['--disable-gpu', '--disable-dev-shm-usage', '--no-sandbox'] });

    // ======================= DESKTOP 1280×720 ==============================
    console.log('\n[1/6] Desktop home desk');
    const desktopCtx: BrowserContext = await browser.newContext({ viewport: DESKTOP });
    const desktop: Page = await desktopCtx.newPage();
    trackErrors(desktop, errors, 'desktop');
    const externalRequests: string[] = [];
    desktop.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:')) externalRequests.push(url);
    });

    await desktop.goto(BASE, { waitUntil: 'networkidle' });
    await desktop.waitForSelector('[data-testid="start-duel"]:not([disabled])');
    await settle(desktop, 450);

    assert((await desktop.locator('button[data-testid^="folder-"]').count()) === 4, 'four paper topic folders on the desk');
    assert((await desktop.locator('button[data-testid^="duration-"]').count()) === 8, 'eight duration pills (10–200 minutes)');
    for (const [mins, cards] of [[10, 24], [20, 48], [30, 72], [60, 144], [90, 216], [120, 288], [150, 360], [200, 480]] as const) {
      const pillText = (await desktop.locator(`[data-testid="duration-${mins}"]`).innerText()).replace(/\s+/g, ' ');
      assert(pillText.includes(`${mins}m`) && pillText.includes(`${cards} cards`), `desktop pill ${mins}m shows ${cards} cards`);
    }
    const fontsOk = await desktop.evaluate(() => {
      const loaded = [...document.fonts]
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replace(/["']/g, ''));
      return loaded.includes('Anton') && loaded.includes('Nunito');
    });
    assert(fontsOk, 'local Anton + Nunito fonts are loaded offline');
    assert(externalRequests.length === 0, `zero external network requests (offline fonts + KaTeX)${externalRequests.length ? ` → ${externalRequests.slice(0, 3).join(', ')}` : ''}`);
    await assertNoHorizontalOverflow(desktop, 'desktop home');
    await assertLayout(desktop, 'desktop home');
    await assertNoRawLatex(desktop, 'desktop home');
    await assertKatexPresent(desktop, 'desktop home', 2);
    await takeShot(desktop, shots, '01_home_desk_desktop.png', '1280×720');

    console.log('\n[2/6] Duration pills + Quick Paper Reference drawer');
    await desktop.locator('[data-testid="duration-20"]').click();
    assert((await desktop.locator('[data-testid="duration-20"]').getAttribute('aria-pressed')) === 'true', '20-min pill selects');
    await desktop.locator('[data-testid="duration-200"]').click();
    const bigSummary = (await desktop.locator('[data-testid="duration-summary"]').innerText()).replace(/\s+/g, ' ').trim().toLowerCase();
    assert(bigSummary.includes('200m') && bigSummary.includes('480 cards'), `duration summary scales to 200m → 480 cards (${bigSummary})`);
    await desktop.locator('[data-testid="duration-30"]').click();
    const midSummary = (await desktop.locator('[data-testid="duration-summary"]').innerText()).replace(/\s+/g, ' ').trim().toLowerCase();
    assert(midSummary.includes('30m') && midSummary.includes('72 cards'), `duration summary scales to 30m → 72 cards (${midSummary})`);
    await desktop.locator('[data-testid="duration-10"]').click();
    assert((await desktop.locator('[data-testid="duration-10"]').getAttribute('aria-pressed')) === 'true', '10-min pill selects');
    assert((await desktop.locator('[data-testid="start-duel"]').innerText()).includes('START DAILY DUEL'), 'duel button ready');

    // Paper folders open a duration picker instead of locking to PLAY 10m.
    await desktop.locator('[data-testid="folder-1"]').click();
    await desktop.waitForSelector('[data-testid="folder-sheet"]');
    assert((await desktop.locator('[data-testid="folder-sheet"] [data-testid^="folder-duration-"]').count()) === 8, 'folder picker offers all eight durations (10m–200m)');
    await desktop.locator('[data-testid="folder-duration-60"]').click();
    const folderSummary = (await desktop.locator('[data-testid="folder-summary"]').innerText()).replace(/\s+/g, ' ').trim().toLowerCase();
    assert(folderSummary.includes('60 minutes') && folderSummary.includes('144 cards'), `folder picker previews 60m → 144 cards (${folderSummary})`);
    await desktop.locator('[data-testid="folder-cancel"]').click();
    await desktop.waitForSelector('[data-testid="folder-sheet"]', { state: 'detached' });
    assert(true, 'folder picker CANCEL closes without starting a session');

    await desktop.locator('[data-testid="open-reference"]').click();
    await desktop.waitForSelector('[data-testid="reference-drawer"]');
    await desktop.waitForSelector('[data-testid="ref-section-t1-prime-list"]');
    assert((await desktop.locator('[data-testid="chapter-tabs"] [data-testid^="chapter-"]').count()) === 11, 'Book shows 11 chapter tabs on desktop');
    const allCount = (await desktop.locator('[data-testid="reference-count"]').innerText()).trim();
    assert(allCount === '161 entries', `Book shows 161 entries in All / Search (${allCount})`);
    await desktop.locator('[data-testid="chapter-geometry"]').click();
    assert((await desktop.locator('[data-testid="reference-count"]').innerText()).trim() === '36 entries', 'Geometry & 3D Solids chapter shows 36 entries');
    await desktop.locator('[data-testid="chapter-all"]').click();
    await desktop.locator('[data-testid="reference-search"]').fill('prime');
    await sleep(150);
    const filteredCount = (await desktop.locator('[data-testid="reference-count"]').innerText()).trim();
    assert(allCount !== filteredCount, `reference search filters entries (${allCount} → ${filteredCount})`);
    assert((await desktop.locator('[data-testid="ref-section-t1-prime-list"]').count()) === 1, 'prime reference section stays visible');
    await assertNoHorizontalOverflow(desktop, 'reference drawer open');
    await desktop.keyboard.press('Escape');
    await desktop.waitForSelector('[data-testid="reference-drawer"]', { state: 'detached' });
    assert(true, 'Escape closes the reference drawer');

    // ======================= DAILY PAPER DUEL (10 min) =====================
    console.log('\n[3/6] Daily Paper Duel: real answers, deliberate MISS, 3-turn re-queue');
    await desktop.locator('[data-testid="start-duel"]').click();
    const firstStop = await waitForTurnOrStop(desktop);
    assert(firstStop === 'card', 'duel starts on a playable card');

    const seenMain = new Set<string>();
    const sequence: string[] = [];
    let firstMissId: string | null = null;
    let requeueVerified = false;
    let mainFirstEncounters = 0;
    let missShotTaken = false;
    let blitzChecks = 0;
    let forgeChecks = 0;
    let slicerChecks = 0;
    const gameShot = { blitz: false, forge: false, slicerDiagram: false };
    let diagramSlicerCard: Card | null = null;

    for (let guard = 0; guard < 80; guard += 1) {
      const stop = await waitForTurnOrStop(desktop);
      if (stop === 'lap') break;
      assert(stop === 'card', 'Victory Lap is mandatory after a miss (summary cannot appear yet)');

      const cardId = await readCurrentCardId(desktop);
      const card = CARD_BY_ID.get(cardId);
      assert(card !== undefined, `turn ${sequence.length + 1}: card ${cardId} exists in the curriculum`);
      const domGame = await desktop.locator('[data-testid="game-card"]').getAttribute('data-game');
      assert(domGame === card.game, `turn ${sequence.length + 1}: ${card.id} renders in its ${card.game} mini-game`);

      const isFirstMainEncounter = !seenMain.has(cardId);
      if (isFirstMainEncounter) {
        seenMain.add(cardId);
        mainFirstEncounters += 1;
      }
      const correct = sequence.length !== 0; // deliberately miss the very first card

      // Capture play-state screenshots before answering.
      if (card.game === 'blitz' && !gameShot.blitz) {
        await assertKatexPresent(desktop, 'Paper Stamp Blitz prompt', 1);
        await assertLayout(desktop, 'Paper Stamp Blitz playing');
        await assertNoRawLatex(desktop, 'Paper Stamp Blitz playing');
        await takeShot(desktop, shots, '02_paper_stamp_blitz.png', '1280×720');
        gameShot.blitz = true;
      } else if (card.game === 'forge' && !gameShot.forge) {
        assert((await desktop.locator('[data-testid^="forge-slot-"]').count()) === card.slots.length, 'Formula Forge renders one blank per slot');
        assert((await desktop.locator('[data-testid="forge-tiles"] [data-tile-index]').count()) === card.tiles.length, 'Formula Forge renders all cut-out tiles');
        await assertKatexPresent(desktop, 'Formula Forge prompt', 2);
        await assertLayout(desktop, 'Formula Forge playing');
        await assertNoRawLatex(desktop, 'Formula Forge playing');
        await takeShot(desktop, shots, '04_cutout_formula_forge.png', '1280×720');
        gameShot.forge = true;
      } else if (card.game === 'slicer' && card.diagram && !gameShot.slicerDiagram) {
        assert((await desktop.locator('[data-testid="game-card"]').getAttribute('data-has-diagram')) === 'true', 'diagram slicer exposes data-has-diagram=true');
        assert((await desktop.locator('[data-testid="diagram-frame"] svg').count()) === 1, 'Sort & Stamp Slicer draws its paper-cutout SVG diagram');
        const slicerPrompt = (await desktop.locator('.prompt-block--slicer').innerText()).trim();
        assert(slicerPrompt.length > 0, `Sort & Stamp Slicer prompt is shown ("${slicerPrompt.slice(0, 40)}…")`);
        await assertLayout(desktop, 'Slicer with diagram playing');
        await assertNoRawLatex(desktop, 'Slicer with diagram playing');
        await takeShot(desktop, shots, '05_sort_stamp_slicer_svg.png', '1280×720');
        gameShot.slicerDiagram = true;
        diagramSlicerCard = card;
      }
      if (card.game === 'blitz') blitzChecks += 1;
      if (card.game === 'forge') forgeChecks += 1;
      if (card.game === 'slicer') slicerChecks += 1;

      await playCard(desktop, card, correct);
      await verifyFeedback(desktop, card, correct);
      await assertNoHorizontalOverflow(desktop, `${correct ? 'correct' : 'miss'} feedback ${card.id}`);
      await assertLayout(desktop, `${correct ? 'correct' : 'miss'} feedback ${card.id}`);

      if (!correct) {
        firstMissId = cardId;
        await settle(desktop, 420);
        await takeShot(desktop, shots, '03_miss_stamp_feedback.png', '1280×720');
        missShotTaken = true;
      }

      sequence.push(cardId);
      if (sequence.length === 5) {
        assert(cardId === firstMissId, 'missed card returns after exactly 3 other turns (Cover-Copy-Compare)');
        requeueVerified = true;
      }
      await advanceFromFeedback(desktop);
    }

    assert(missShotTaken && firstMissId !== null, 'deliberate miss captured in 03_miss_stamp_feedback.png');
    assert(requeueVerified, '3-turn re-queue verified in the live session');
    assert(mainFirstEncounters === 24, `10-minute duel served exactly 24 first-pass cards (saw ${mainFirstEncounters})`);
    assert(sequence.length === 25, `queue held 24 cards + 1 re-queued miss (saw ${sequence.length} main-phase turns)`);
    assert(blitzChecks > 0 && forgeChecks > 0 && slicerChecks > 0, `duel interleaved games (blitz ${blitzChecks}, forge ${forgeChecks}, slicer ${slicerChecks})`);

    // ======================= VICTORY LAP ====================================
    console.log('\n[4/6] Victory Lap: Fix Your Misses');
    await desktop.waitForSelector('[data-testid="lap-intro"]');
    const lapText = (await desktop.locator('[data-testid="lap-intro"]').innerText()).replace(/\s+/g, ' ');
    assert(lapText.includes('VICTORY LAP'), 'Victory Lap intro card appears after the main queue empties');
    assert(lapText.includes('FIX YOUR MISSES'), 'Victory Lap carries the FIX YOUR MISSES stamp');
    assert(lapText.includes('You missed 1 card'), 'Victory Lap lists the missed card count');
    await assertNoHorizontalOverflow(desktop, 'Victory Lap intro');
    await assertLayout(desktop, 'Victory Lap intro');
    await takeShot(desktop, shots, '07_victory_lap_intro.png', '1280×720');

    await desktop.locator('[data-testid="start-lap"]').click();
    const lapStop = await waitForTurnOrStop(desktop);
    assert(lapStop === 'card', 'Victory Lap starts replaying missed cards');
    const lapCardId = await readCurrentCardId(desktop);
    assert(lapCardId === firstMissId, 'Victory Lap replays exactly the missed card');
    const lapCard = CARD_BY_ID.get(lapCardId);
    assert(lapCard !== undefined, 'Victory Lap card exists in the curriculum');
    await playCard(desktop, lapCard, true);
    await verifyFeedback(desktop, lapCard, true);
    await advanceFromFeedback(desktop);

    // ======================= SUMMARY RECEIPT ================================
    console.log('\n[5/6] Summary receipt');
    await desktop.waitForSelector('[data-testid="summary-screen"]');
    await settle(desktop, 500);
    const stampText = (await desktop.locator('[data-testid="recall-stamp"]').innerText()).replace(/\s+/g, ' ');
    assert(stampText.includes('100%') && stampText.includes('RECALL'), 'summary carries the 100% RECALL stamp');
    const accText = (await desktop.locator('[data-testid="summary-accuracy"]').innerText()).trim();
    assert(accText === '96%', `first-pass accuracy is 96% (23/24 first-pass hits): got ${accText}`);
    const missesText = (await desktop.locator('[data-testid="summary-misses"]').innerText()).trim();
    assert(missesText === '1 / 1', `Victory Lap fixed 1 of 1 miss: got ${missesText}`);
    const streakText = (await desktop.locator('[data-testid="summary-streak"]').innerText()).replace(/\s+/g, ' ').trim();
    assert(/1\s+day/.test(streakText), `daily streak shows 1 day: got "${streakText}"`);
    const receiptRows = await desktop.$$eval('.receipt-row', (els) => els.map((el) => (el.textContent ?? '').replace(/\s+/g, ' ')));
    assert(
      receiptRows.some((r) => r.includes('Total answers stamped') && r.endsWith('26')),
      `total answers stamped = 26 (24 first pass + 1 re-queue + 1 Victory Lap): ${receiptRows.find((r) => r.includes('Total answers stamped')) ?? 'missing'}`,
    );
    assert(
      receiptRows.some((r) => r.includes('Cards in run') && r.includes('24')),
      'receipt reports 24 cards in the run',
    );
    await assertNoHorizontalOverflow(desktop, 'summary receipt');
    await assertLayout(desktop, 'summary receipt');
    await assertNoRawLatex(desktop, 'summary receipt');
    await takeShot(desktop, shots, '06_victory_lap_summary.png', '1280×720');

    await desktop.locator('[data-testid="back-to-desk-btn"]').click();
    await desktop.waitForSelector('[data-testid="start-duel"]:not([disabled])');
    await settle(desktop, 350);
    const homeStreak = (await desktop.locator('[data-testid="stat-streak"]').innerText()).replace(/\s+/g, ' ').trim();
    assert(/1\s+day streak/i.test(homeStreak), `desk streak chip shows 1 day after the session: got "${homeStreak}"`);
    assert((await desktop.locator('[data-testid="folder-mastery-0"]').count()) === 1, 'desk re-renders folder mastery after the session');

    // Fallback for the diagram-slicer screenshot if the daily draw had none.
    if (!gameShot.slicerDiagram) {
      console.log('  Daily draw had no diagram slicer card — capturing one from a focused Part 3 folder session.');
      for (const folder of [3, 2] as const) {
        await desktop.locator(`[data-testid="folder-${folder}"]`).click();
        await desktop.waitForSelector('[data-testid="folder-sheet"]');
        await desktop.locator('[data-testid="folder-duration-10"]').click();
        await desktop.locator('[data-testid="folder-start"]').click();
        const started = await waitForTurnOrStop(desktop);
        assert(started === 'card', `Part ${folder === 3 ? '3' : '2'} folder session starts`);
        for (let i = 0; i < 30 && !gameShot.slicerDiagram; i += 1) {
          const stop = await waitForTurnOrStop(desktop);
          if (stop !== 'card') break;
          const cid = await readCurrentCardId(desktop);
          const c = CARD_BY_ID.get(cid);
          if (!c) throw new Error(`Unknown card ${cid}`);
          if (c.game === 'slicer' && c.diagram) {
            assert((await desktop.locator('[data-testid="diagram-frame"] svg').count()) === 1, 'focused session renders the diagram SVG');
            await takeShot(desktop, shots, '05_sort_stamp_slicer_svg.png', '1280×720');
            gameShot.slicerDiagram = true;
            diagramSlicerCard = c;
            break;
          }
          await playCard(desktop, c, true);
          await verifyFeedback(desktop, c, true);
          await advanceFromFeedback(desktop);
        }
        await desktop.locator('[data-testid="exit-session"]').click();
        await desktop.waitForSelector('[data-testid="start-duel"]:not([disabled])');
        if (gameShot.slicerDiagram) break;
      }
    }
    assert(gameShot.slicerDiagram && diagramSlicerCard !== null, '05_sort_stamp_slicer_svg.png captured a diagram slicer card');
    assert(gameShot.blitz && gameShot.forge, '02 blitz + 04 formula forge screenshots captured live play states');

    await desktopCtx.close();

    // ======================= PHONE VIEWPORTS =================================
    console.log('\n[6/9] Phone 390×844');
    await verifyPhone(browser, {
      viewport: MOBILE,
      label: '390×844',
      tag: 'phone390',
      shots,
      errors,
      shotHome: '01_home_desk_mobile.png',
      shotChapters: '11_book_chapters_mobile.png',
      shotFractions: '12_book_fractions_mobile.png',
      shotPrimes: '13_book_primes_mobile.png',
      shot3d: '14_book_3d_mobile.png',
      shotFolder: '19_folder_sheet_mobile.png',
      shotDrill: '08_mobile_session.png',
      shotHint: '15_mobile_hint_open.png',
    });

    console.log('\n[7/9] Phone 412×915');
    await verifyPhone(browser, {
      viewport: { width: 412, height: 915 },
      label: '412×915',
      tag: 'phone412',
      shots,
      errors,
      shotHome: '10_home_mobile_412x915.png',
      shotChapters: '17_book_chapters_412x915.png',
      shot3d: '14b_book_3d_412x915.png',
      shotDrill: '16_drill_hint_412x915.png',
      shotHint: '18_hint_open_412x915.png',
    });

    console.log('\n[8/9] Phone 360×800');
    await verifyPhone(browser, {
      viewport: { width: 360, height: 800 },
      label: '360×800',
      tag: 'phone360',
      shots,
      errors,
      shotHome: '09_home_mobile_360x800.png',
      shotChapters: '17b_book_chapters_360x800.png',
      shot3d: '20_book_3d_360x800.png',
      shotDrill: '21_drill_360x800.png',
      shotHint: '22_hint_open_360x800.png',
    });

    // ======================= ERROR GATE ====================================
    assert(errors.length === 0, `zero console errors and zero uncaught page errors${errors.length ? ` → ${errors.slice(0, 5).join(' | ')}` : ''}`);

    const required = [
      '01_home_desk_desktop.png',
      '01_home_desk_mobile.png',
      '02_paper_stamp_blitz.png',
      '03_miss_stamp_feedback.png',
      '04_cutout_formula_forge.png',
      '05_sort_stamp_slicer_svg.png',
      '06_victory_lap_summary.png',
      '08_mobile_session.png',
      '09_home_mobile_360x800.png',
      '10_home_mobile_412x915.png',
      '11_book_chapters_mobile.png',
      '12_book_fractions_mobile.png',
      '13_book_primes_mobile.png',
      '14_book_3d_mobile.png',
      '15_mobile_hint_open.png',
      '16_drill_hint_412x915.png',
      '17_book_chapters_412x915.png',
      '18_hint_open_412x915.png',
      '19_folder_sheet_mobile.png',
      '20_book_3d_360x800.png',
      '21_drill_360x800.png',
      '22_hint_open_360x800.png',
    ];
    const missing = required.filter((name) => !shots.some((s) => s.name === name));
    assert(missing.length === 0, `all required screenshots captured (${required.length} required, ${shots.length} written, incl. Victory Lap intro)`);

    console.log('\nQA VISUAL GATE PASSED');
    console.log('Screenshots in qa_screenshots/:');
    for (const s of shots) console.log(`  - ${s.name} (${s.viewport})`);
  } finally {
    if (browser) await browser.close().catch(() => undefined);
    if (server) server.kill();
  }
}

main().catch((err) => {
  console.error('\nQA VISUAL GATE FAILED');
  console.error(err instanceof Error ? err.stack ?? err.message : String(err));
  process.exitCode = 1;
});
