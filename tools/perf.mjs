#!/usr/bin/env node
// Frame-time benchmark for the fsociety00 game (phase 5.1). See tools/README.md.
//
//   node tools/perf.mjs [--throttle=4] [--boot=60] [--puzzle=20] [--runs=1] [--site=<dir>] [--query=<qs>] [--headed]
//
// Plays the first --boot seconds after INITIALIZE (no skip) and then, in a fresh page, skips to the Level 01 shell
// and idles --puzzle seconds on it, at 390x844 (mobile, DPR 2) with the CPU slowed --throttle times through CDP.
// Frame times are requestAnimationFrame deltas collected by a test-only init script (the game exposes no global).
// Headless frames are rarely late (raster and compositing are not throttled), so it also reports main-thread
// cost from CDP Performance.getMetrics: busy % of wall time, and style recalc + layout in ms per second.

import http from 'node:http';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? fallback;
const siteDir = path.resolve(option('site', path.join(root, 'sites/fsociety00/public')));
const throttle = Number(option('throttle', 4));
const bootSeconds = Number(option('boot', 60));
const puzzleSeconds = Number(option('puzzle', 20));
const runs = Number(option('runs', 1));
const query = option('query', '');

// shortcut: loadPlaywright and the static server are copied from smoke.mjs; move both to a shared module if a third tool needs them.
function loadPlaywright() {
  const bases = [process.env.PLAYWRIGHT_MODULE_PATH, process.cwd(), '/opt/npm-tools/node_modules', '/opt/node-tools/node_modules'];
  try { bases.push(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()); } catch { /* no npm */ }
  const require = createRequire(import.meta.url);
  for (const base of bases.filter(Boolean)) {
    try { return require(require.resolve('playwright', { paths: [base] })); } catch { /* try next */ }
  }
  throw new Error('Playwright not found. Set PLAYWRIGHT_MODULE_PATH or see tools/README.md.');
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.json': 'application/json' };

function startServer() {
  const server = http.createServer(async (req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(siteDir, path.normalize(pathname.endsWith('/') ? `${pathname}index.html` : pathname).replace(/^([/\\])+/, ''));
    if (!file.startsWith(siteDir)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () =>
    resolve({ url: `http://127.0.0.1:${server.address().port}/${query ? `?${query}` : ''}`, close: () => server.close() })));
}

// ---------------------------------------------------------------- statistics

const FRAME = 1000 / 60;
const percentile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];

function stats(deltas) {
  const sorted = [...deltas].sort((a, b) => a - b);
  const total = deltas.reduce((sum, d) => sum + d, 0);
  return {
    frames: deltas.length,
    fps: deltas.length ? Math.round((deltas.length / total) * 1000 * 10) / 10 : 0,
    p50: percentile(sorted, 50) ?? 0,
    p95: percentile(sorted, 95) ?? 0,
    max: sorted.at(-1) ?? 0,
    // A 50 ms delta at 60 Hz means two vsyncs passed without a frame.
    dropped: deltas.reduce((sum, d) => sum + Math.max(0, Math.round(d / FRAME) - 1), 0),
  };
}

{ // self-check
  const s = stats([16, 17, 16, 50, 17, 16, 16, 17, 16, 100]);
  assert.equal(s.p50, 16); assert.equal(s.p95, 100); assert.equal(s.max, 100); assert.equal(s.dropped, 2 + 5);
  assert.equal(stats([]).frames, 0);
  // the game's adaptive-quality decisions (js/perf.js)
  const { looksWeak, sustainedSlow } = await import(pathToFileURL(path.join(root, 'sites/fsociety00/public/js/perf.js')).href);
  assert.equal(looksWeak({ cores: 8, memory: 8, coarse: false, shortSide: 800 }), false);
  assert.equal(looksWeak({ cores: 4, memory: 0, coarse: false, shortSide: 800 }), true);
  assert.equal(looksWeak({ cores: 0, memory: 2, coarse: false, shortSide: 800 }), true);
  assert.equal(looksWeak({ cores: 8, memory: 8, coarse: true, shortSide: 390 }), true);
  assert.equal(looksWeak({ cores: 8, memory: 8, coarse: true, shortSide: 768 }), false);
  assert.equal(sustainedSlow([40]), false);
  assert.equal(sustainedSlow([40, 20, 40]), false);
  assert.equal(sustainedSlow([16, 30, 40]), true);
}

// ------------------------------------------------------------------ browsing

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MOBILE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

// Test-only probe: every rAF delta since the last reset.
const PROBE = () => {
  let frames = [];
  let last = 0;
  const tick = (now) => { if (last) frames.push(now - last); last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  Object.defineProperty(window, '__perfTake', { value: () => { const out = frames; frames = []; return out; } });
};

async function openPage(browser, server, problems) {
  const context = await browser.newContext(MOBILE);
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/voice clip/i.test(m.text())) problems.push(`console.error: ${m.text()}`); });
  await page.addInitScript(PROBE);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await cdp.send('Performance.enable');
  await page.goto(server.url);
  return { page, context, cdp };
}

const metrics = async (cdp) => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));

async function sample({ page, cdp }, seconds) {
  await page.evaluate(() => window.__perfTake());
  const before = await metrics(cdp);
  await sleep(seconds * 1000);
  const after = await metrics(cdp);
  const wall = after.Timestamp - before.Timestamp;
  const perSecond = (name) => ((after[name] - before[name]) / wall) * 1000;
  return {
    ...stats(await page.evaluate(() => window.__perfTake())),
    busy: perSecond('TaskDuration') / 10,
    styleLayout: perSecond('RecalcStyleDuration') + perSecond('LayoutDuration'),
  };
}

async function holdSkip(page, label) {
  await page.waitForFunction((word) => {
    const hint = document.getElementById('skipHint');
    return !hint.hidden && hint.querySelector('.skip-label').textContent.includes(word);
  }, label, { timeout: 120000 });
  await page.locator('#skipHint').focus();
  await page.keyboard.down('Space');
  await sleep(3300);
  await page.keyboard.up('Space');
}

async function measureBoot(browser, server, problems) {
  const opened = await openPage(browser, server, problems);
  const { page, context } = opened;
  await page.click('#initialize');
  const result = await sample(opened, bootSeconds);
  await context.close();
  return result;
}

async function measurePuzzle(browser, server, problems) {
  const opened = await openPage(browser, server, problems);
  const { page, context } = opened;
  await page.click('#initialize');
  await holdSkip(page, 'BOOT');
  await holdSkip(page, 'INTRO');
  await page.click('.choices .choice[data-id="unknown"]', { timeout: 120000 });
  await page.waitForFunction(() => document.getElementById('output').textContent.includes('type help.'), null, { timeout: 240000 });
  const result = await sample(opened, puzzleSeconds);
  await context.close();
  return result;
}

// ---------------------------------------------------------------------- main

const { chromium } = loadPlaywright();
const server = await startServer();
const browser = await chromium.launch({ headless: !args.includes('--headed'), args: ['--autoplay-policy=no-user-gesture-required'] });
console.log(`perf: ${siteDir}${query ? ` ?${query}` : ''}, 390x844 DPR 2, CPU throttle ${throttle}x, ${runs} run(s)\n`);

const problems = [];
const rows = [];
try {
  for (let run = 1; run <= runs; run++) {
    rows.push({ run, scene: `boot first ${bootSeconds}s`, ...await measureBoot(browser, server, problems) });
    rows.push({ run, scene: `puzzle idle ${puzzleSeconds}s`, ...await measurePuzzle(browser, server, problems) });
  }
} finally {
  await browser.close();
  server.close();
}

const ms = (v) => v.toFixed(1).padStart(6);
console.log('run  scene                 frames    fps  p50 ms  p95 ms  max ms  dropped  busy %  style+layout ms/s');
for (const r of rows) {
  console.log(`${String(r.run).padEnd(4)} ${r.scene.padEnd(20)} ${String(r.frames).padStart(7)} ${String(r.fps).padStart(6)}  ${ms(r.p50)}  ${ms(r.p95)}  ${ms(r.max)}  ${String(r.dropped).padStart(7)}  ${ms(r.busy)}  ${ms(r.styleLayout)}`);
}
if (problems.length) {
  console.log(`\n${problems.length} page problem(s):\n${[...new Set(problems)].join('\n')}`);
  process.exit(1);
}
