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
      if (rect.left < -1 || rect.right > vw + 1) {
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
// Main QA flow
// ---------------------------------------------------------------------------
async function main(): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  const shots: ShotLog[] = [];
  const errors: string[] = [];
  const server = await ensurePreview();
  let browser: Browser | null = null;

  try {
    browser = await chromium.launch({ args: ['--disable-gpu', '--disable-dev-shm-usage'] });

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
    assert((await desktop.locator('[data-testid^="duration-"]').count()) === 4, 'four duration pills (10/15/20/30)');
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
    await desktop.locator('[data-testid="duration-10"]').click();
    assert((await desktop.locator('[data-testid="duration-10"]').getAttribute('aria-pressed')) === 'true', '10-min pill selects');
    assert((await desktop.locator('[data-testid="start-duel"]').innerText()).includes('START DAILY DUEL'), 'duel button ready');

    await desktop.locator('[data-testid="open-reference"]').click();
    await desktop.waitForSelector('[data-testid="reference-drawer"]');
    await desktop.waitForSelector('[data-testid="ref-section-t1-prime-list"]');
    const allCount = (await desktop.locator('[data-testid="reference-count"]').innerText()).trim();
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

    // ======================= MOBILE 390×844 ================================
    console.log('\n[6/6] Mobile home desk + reference drawer (390×844)');
    const mobileCtx: BrowserContext = await browser.newContext({ viewport: MOBILE });
    const mobile: Page = await mobileCtx.newPage();
    trackErrors(mobile, errors, 'mobile');
    await mobile.goto(BASE, { waitUntil: 'networkidle' });
    await mobile.waitForSelector('[data-testid="start-duel"]:not([disabled])');
    await settle(mobile, 450);
    await assertNoHorizontalOverflow(mobile, 'mobile home');
    await assertLayout(mobile, 'mobile home');
    await assertNoRawLatex(mobile, 'mobile home');
    await takeShot(mobile, shots, '01_home_desk_mobile.png', '390×844', true);

    await mobile.locator('[data-testid="open-reference"]').click();
    await mobile.waitForSelector('[data-testid="reference-drawer"]');
    await mobile.locator('[data-testid="reference-search"]').fill('cone');
    await sleep(150);
    const mobileCount = (await mobile.locator('[data-testid="reference-count"]').innerText()).trim();
    assert(mobileCount !== '0 entries', `mobile reference search finds entries (${mobileCount})`);
    await assertNoHorizontalOverflow(mobile, 'mobile reference drawer');
    await mobile.keyboard.press('Escape');
    await mobile.waitForSelector('[data-testid="reference-drawer"]', { state: 'detached' });

    // Mute toggle is present in the top bar and flips its pressed state both ways.
    const muteBtn = mobile.locator('[data-testid="mute-toggle"]');
    assert((await muteBtn.getAttribute('aria-pressed')) === 'false', 'sound starts on for a fresh profile');
    await muteBtn.click();
    assert((await muteBtn.getAttribute('aria-pressed')) === 'true', 'mute toggle switches sound off');
    await muteBtn.click();
    assert((await muteBtn.getAttribute('aria-pressed')) === 'false', 'mute toggle switches sound back on');

    // Phone gameplay at 390×844: the card and its primary answer control fit without scrolling.
    await mobile.locator('[data-testid="start-duel"]').click();
    await mobile.waitForSelector('[data-testid="game-card"]');
    await mobile.waitForSelector('[data-testid="pad-stamp"], .choice-tile, .forge-tile, .bucket-btn');
    await settle(mobile, 420);
    const primaryBox = await mobile
      .locator('[data-testid="pad-stamp"], .choice-tile, .forge-tile, .bucket-btn')
      .first()
      .boundingBox();
    assert(primaryBox !== null, 'mobile session shows a primary answer control');
    assert(
      primaryBox.y + primaryBox.height <= 844,
      `mobile primary answer control fits inside 390×844 (bottom ${Math.round(primaryBox.y + primaryBox.height)}px)`,
    );
    const mobileCardBox = await mobile.locator('[data-testid="game-card"]').boundingBox();
    assert(mobileCardBox !== null, 'mobile session shows the gameplay card');
    assert(
      mobileCardBox.y + mobileCardBox.height <= 844,
      `mobile gameplay card fits inside 390×844 (bottom ${Math.round(mobileCardBox.y + mobileCardBox.height)}px)`,
    );
    assert((await mobile.locator('[data-testid="mute-toggle"]').count()) === 1, 'mute toggle stays in the session top bar');
    await assertNoHorizontalOverflow(mobile, 'mobile gameplay');
    await assertLayout(mobile, 'mobile gameplay');
    await assertNoRawLatex(mobile, 'mobile gameplay');
    await takeShot(mobile, shots, '08_mobile_session.png', '390×844');
    await mobile.locator('[data-testid="exit-session"]').click();
    await mobile.waitForSelector('[data-testid="start-duel"]:not([disabled])');
    await mobileCtx.close();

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
