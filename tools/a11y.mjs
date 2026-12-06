#!/usr/bin/env node
// Accessibility audit of the fsociety00 game with axe-core (phase 9.6). See tools/README.md.
//
//   node tools/a11y.mjs [--viewport=WxH] [--json]
//
// Plays through the screens (launch, boot, trust choice, puzzle, case board, source viewer, developer console,
// game-over panel) in reduced motion at 1280x800 (or --viewport) and runs axe-core on each, WCAG 2.x A/AA rules.
// Phase 10: then the same screens on the Czech page /cs/ (their names start with "cs:").
// Exit code 1 when a screen has a violation. axe-core is a dev-only download: it is looked up in
// $AXE_CORE_PATH, E:\node-tools\node_modules, the working directory and the npm global root (never deployed).

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteDir = path.join(root, 'sites/fsociety00/public');
const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const require = createRequire(import.meta.url);

function find(name, extra) {
  const bases = [...extra, process.cwd(), '/opt/npm-tools/node_modules', '/opt/node-tools/node_modules'];
  try { bases.push(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()); } catch { /* no npm */ }
  for (const base of bases.filter(Boolean)) {
    try { return require.resolve(name, { paths: [base] }); } catch { /* next */ }
  }
  throw new Error(`${name} not found (see tools/README.md)`);
}
const { chromium } = require(find('playwright', [process.env.PLAYWRIGHT_MODULE_PATH]));
const axeSource = await readFile(find('axe-core/axe.min.js', [process.env.AXE_CORE_PATH, 'E:/node-tools/node_modules']), 'utf8');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(siteDir, path.normalize(p));
  if (!file.startsWith(siteDir)) { res.writeHead(403).end(); return; }
  try { res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'text/plain' }).end(await readFile(file)); } catch { res.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));

const size = option('viewport')?.match(/^(\d+)x(\d+)$/);
const viewport = size ? { width: Number(size[1]), height: Number(size[2]) } : { width: 1280, height: 800 };
const browser = await chromium.launch();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
// Phase 10: the same screens on the Czech page; it waits for the Czech text of "type help." from the game's table.
const { CS } = await import(pathToFileURL(path.join(siteDir, 'js/i18n/cs.js')).href);

async function playThrough(route, prefix, helpMarker) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  await page.route('**/js/story-data/constants.js', async (request) => {
    const response = await request.fetch(); // a short trace window, so the game-over screen comes quickly
    await request.fulfill({ response, body: (await response.text()).replace(/afterTrust: \d+,/, 'afterTrust: 20,') });
  });
  async function audit(screen) {
    await page.evaluate(axeSource);
    const found = await page.evaluate(async () => {
      const { violations } = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      return violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ')) }));
    });
    results.push({ screen: prefix + screen, violations: found });
  }

  await page.goto(`http://127.0.0.1:${server.address().port}${route}`);
  await audit('launch dialog');
  await page.click('#initialize');
  await sleep(1500);
  await audit('boot');
  await page.waitForSelector('.choices .choice', { timeout: 60000 });
  await audit('trust choice');
  await page.click('.choices .choice[data-id="unknown"]');
  await page.waitForFunction((marker) => document.getElementById('output').textContent.includes(marker), helpMarker, { timeout: 60000 });
  await audit('Level 01 shell');
  const send = async (text) => { await page.fill('.tty-input', text); await page.press('.tty-input', 'Enter'); await sleep(500); };
  await send('board');
  await page.waitForSelector('dialog.case-dialog[open]');
  await audit('case board');
  await page.keyboard.press('Escape');
  await send('source index.html');
  await page.waitForSelector('.source-viewer');
  await audit('source viewer');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Shift+Alt+KeyD');
  await page.waitForSelector('dialog.developer-panel[open] .developer-action');
  await audit('developer console');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('powerPanel').open, null, { timeout: 90000 });
  await audit('game-over panel');
  await page.close();
}

await playThrough('/', '', 'type help.');
await playThrough('/cs/', 'cs: ', CS['type help.']);
await browser.close();
server.close();

if (args.includes('--json')) console.log(JSON.stringify(results, null, 2));
else {
  for (const { screen, violations } of results) {
    console.log(`${violations.length ? 'FAIL' : 'ok  '}  ${screen}`);
    for (const v of violations) console.log(`      ${v.impact} ${v.id}: ${v.help}\n        ${v.nodes.join('\n        ')}`);
  }
}
const total = results.reduce((sum, r) => sum + r.violations.length, 0);
console.log(total ? `\n${total} violation(s)` : '\nno axe violations (WCAG 2.1 A/AA rules) on any screen');
process.exit(total ? 1 : 0);
