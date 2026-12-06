#!/usr/bin/env node
// Renders the main site's link-preview image (Open Graph / Twitter) to sites/main/public/og.png, 1200x630.
//
//   node tools/make-og.mjs
//
// Rerun after changing the text below. Colors match the :root tokens in sites/main/public/styles.css.
// Playwright is looked up like in a11y.mjs (dev-only, never deployed).

import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'sites/main/public/og.png');
const require = createRequire(import.meta.url);
function find(name, extra) {
  const bases = [...extra, process.cwd()];
  try { bases.push(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()); } catch { /* no npm */ }
  for (const base of bases.filter(Boolean)) { try { return require.resolve(name, { paths: [base] }); } catch { /* next */ } }
  throw new Error(`${name} not found (see tools/README.md)`);
}
const { chromium } = require(find('playwright', [process.env.PLAYWRIGHT_MODULE_PATH]));

const html = `<!DOCTYPE html><html><head><style>
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; color: #e9f0ec;
    font-family: Inter, "Segoe UI", sans-serif;
    background: radial-gradient(ellipse at 78% 22%, rgba(111, 19, 31, 0.32), transparent 520px),
      radial-gradient(ellipse at 5% 90%, rgba(84, 18, 27, 0.2), transparent 480px), #10090c; }
  .grid { position: absolute; inset: 0; opacity: 0.6;
    background-image: linear-gradient(rgba(142, 43, 53, 0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(142, 43, 53, 0.09) 1px, transparent 1px);
    background-size: 52px 52px; }
  .frame { position: absolute; inset: 40px; border: 1px solid rgba(222, 179, 184, 0.16); }
  .mono { font-family: "Cascadia Code", Consolas, monospace; letter-spacing: 0.14em; }
  .kicker { position: absolute; left: 96px; top: 112px; color: #d0c0c2; font-size: 22px; }
  .kicker b { color: #ff4652; font-weight: 400; }
  h1 { position: absolute; left: 88px; top: 160px; margin: 0; font-size: 150px; line-height: 1; letter-spacing: -0.09em; font-weight: 760; }
  h1 span { color: #ff4652; }
  .line { position: absolute; left: 96px; top: 356px; color: #96a49f; font-size: 38px; letter-spacing: -0.01em; }
  .tags { position: absolute; left: 96px; bottom: 96px; display: flex; gap: 14px; }
  .tags i { padding: 10px 14px; border: 1px solid rgba(255, 70, 82, 0.3); color: #c2a6ab; font: normal 20px "Cascadia Code", Consolas, monospace; letter-spacing: 0.1em; }
  .url { position: absolute; right: 96px; bottom: 104px; color: #ff4652; font-size: 22px; }
  .core { position: absolute; right: 150px; top: 120px; width: 150px; height: 150px; display: grid; place-items: center;
    border: 1px solid rgba(255, 70, 82, 0.58); background: rgba(22, 8, 12, 0.92); box-shadow: 0 0 60px rgba(157, 18, 34, 0.3); }
  .core::before { content: ""; position: absolute; inset: -14px; border: 1px solid rgba(255, 70, 82, 0.2); transform: rotate(45deg); }
  .core b { color: #ffd9dc; font-size: 64px; letter-spacing: -0.1em; }
</style></head><body>
  <div class="grid"></div><div class="frame"></div>
  <div class="kicker mono"><b>+</b> INDEPENDENT WORK // DIGITAL SPACE</div>
  <h1>Filiposakkq<span>.</span></h1>
  <div class="line">Games, mods and interactive stories.</div>
  <div class="core"><b>F</b></div>
  <div class="tags"><i>FSOCIETY00</i><i>VEKTRA</i><i>CYBERROGUELITE</i><i>MODS</i></div>
  <div class="url mono">FILIPOSAKKQ.DEV</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.screenshot({ path: out });
await browser.close();
console.log(`wrote ${path.relative(root, out)}`);
