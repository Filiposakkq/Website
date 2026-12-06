#!/usr/bin/env node
// Checks of the main site (sites/main/public) for phase 8. See tools/README.md.
//
//   node tools/main-site.mjs [--shots=DIR] [--json]
//
// Serves the site on a random local port and, in Chromium:
//   1. loads it at 1280x800 and fails on console errors, page errors or failed requests;
//   2. runs axe-core (WCAG 2.1 A/AA) once with motion and once with reduced motion;
//   3. walks the page with the keyboard: skip link first; the "where my projects come from" map links to real projects
//      with Enter/Space, the Czech phrase carries lang="cs", the "fsociety" key sequence opens the dialog,
//      focus moves into it and Escape closes it and returns focus;
//   4. checks that the project card's pointermove handler reads no layout and that the reveal items reveal once;
//   5. with reduced motion, checks that no element is still mid transform/animation;
//   6. with --shots=DIR, saves full-page screenshots at 360, 390, 768 and 1280 px wide.
// Exit code 1 when any check fails. Playwright and axe-core are dev-only (see tools/README.md).

import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteDir = path.join(root, 'sites/main/public');
const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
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

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' };
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(siteDir, path.normalize(p));
  if (!file.startsWith(siteDir)) { res.writeHead(403).end(); return; }
  try { res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'text/plain' }).end(await readFile(file)); } catch { res.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail }); };
const browser = await chromium.launch();

async function open(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, ...options });
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()}`));
  await page.goto(url, { waitUntil: 'load' });
  return { page, problems };
}

async function axe(page, label) {
  await page.evaluate(axeSource);
  const violations = await page.evaluate(async () => {
    const { violations } = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(', ')}`);
  });
  check(`axe ${label}: no WCAG A/AA violations`, violations.length === 0, violations.join(' | '));
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    // behavior 'instant': the page sets scroll-behavior: smooth, which would make each step a slow animation.
    for (let y = 0; y <= document.body.scrollHeight; y += 300) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 80)); }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(1500); // reveal animations (650 ms + stagger) and entry animations (up to 1.5 s)
}

// --- 1-4: default motion -------------------------------------------------------------------------------
{
  const { page, problems } = await open();
  await scrollThrough(page);
  await axe(page, 'motion');

  // Reveal: every reveal item ends visible; no reveal item sits inside another one (compounding transforms).
  const reveal = await page.evaluate(() => {
    const items = [...document.querySelectorAll('.reveal-item')];
    return {
      count: items.length,
      hidden: items.filter((el) => !el.classList.contains('is-visible')).map((el) => el.className),
      nested: items.filter((el) => el.parentElement.closest('.reveal-item, [style*="animation"]')).map((el) => el.className),
      animatedAncestors: items.filter((el) => {
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
          if (getComputedStyle(a).animationName !== 'none') return true;
        }
        return false;
      }).map((el) => el.className),
    };
  });
  check('reveal: every reveal item became visible', reveal.count > 0 && reveal.hidden.length === 0, reveal.hidden.join(', '));
  check('reveal: no reveal item inside another reveal item', reveal.nested.length === 0, reveal.nested.join(', '));
  check('reveal: no reveal item inside an animated ancestor', reveal.animatedAncestors.length === 0, reveal.animatedAncestors.join(', '));
  const willChange = await page.evaluate(() => [...document.querySelectorAll('*')].filter((el) => getComputedStyle(el).willChange !== 'auto').map((el) => el.className));
  check('performance: no will-change left on', willChange.length === 0, willChange.join(', '));

  const cls = await page.evaluate(() => new Promise((resolve) => {
    let sum = 0;
    new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) sum += e.value; })
      .observe({ type: 'layout-shift', buffered: true });
    setTimeout(() => resolve(sum), 100);
  }));
  check('performance: cumulative layout shift < 0.1', cls < 0.1, cls.toFixed(4));

  // Pointer handler on the project card: count layout reads during pointermove.
  const card = page.locator('.project-card');
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.waitForTimeout(400);
  const lift = await card.evaluate((el) => getComputedStyle(el).transform);
  check('reveal: the project card hover lift is not overridden by the reveal', lift === 'matrix(1, 0, 0, 1, 0, -4)', lift);
  await page.evaluate(() => {
    window.__layoutReads = 0;
    const proto = Element.prototype; const original = proto.getBoundingClientRect;
    proto.getBoundingClientRect = function wrapped(...a) { window.__layoutReads += 1; return original.apply(this, a); };
  });
  for (let i = 0; i < 20; i += 1) await page.mouse.move(box.x + 20 + i * 10, box.y + 30 + i * 3);
  const reads = await page.evaluate(() => window.__layoutReads);
  check('performance: project card pointermove reads no layout', reads === 0, `${reads} getBoundingClientRect calls`);
  const pointerX = await card.evaluate((el) => el.style.getPropertyValue('--pointer-x'));
  check('performance: project card spotlight follows the pointer', pointerX !== '', pointerX);

  // Keyboard walk.
  await page.mouse.move(0, 0);
  await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement?.blur(); });
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => ({ cls: document.activeElement.className, href: document.activeElement.getAttribute('href') }));
  check('keyboard: skip link is the first focusable element', first.cls.includes('skip-link') && first.href === '#main', JSON.stringify(first));
  const skipTarget = await page.evaluate(() => { const t = document.querySelector(document.activeElement.getAttribute('href')); return t ? t.tagName : null; });
  check('keyboard: skip link target exists', skipTarget !== null, String(skipTarget));

  const focusOutline = await page.evaluate(() => {
    const bad = [];
    for (const el of document.querySelectorAll('a[href], button')) {
      if (el.closest('dialog:not([open])')) continue;
      el.focus({ focusVisible: true });
      if (document.activeElement !== el) continue;
      const s = getComputedStyle(el);
      if (!el.matches(':focus-visible')) continue;
      if (s.outlineStyle === 'none' || parseFloat(s.outlineWidth) < 1) bad.push(el.className || el.textContent.trim().slice(0, 20));
    }
    document.activeElement.blur();
    return bad;
  });
  check('keyboard: every link and button shows a focus outline', focusOutline.length === 0, focusOutline.join(', '));

  // About: "where my projects come from". Every row ends in a link to a project on this page, the wires
  // have finished drawing (the section was scrolled through above), and the motto's Czech half is marked.
  const origins = await page.evaluate(() => ({
    rows: document.querySelectorAll('.origin').length,
    broken: [...document.querySelectorAll('.origin-to')].map((a) => a.getAttribute('href')).filter((h) => !h?.startsWith('#') || !document.getElementById(h.slice(1))),
    wires: [...document.querySelectorAll('.origin-node')].map((n) => getComputedStyle(n, '::after')).filter((a) => a.display !== 'none' && !['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(a.transform)).length,
    motto: document.querySelector('.about-motto [lang="cs"]')?.textContent,
    languages: document.querySelectorAll('.lang-chart li').length,
    stat: document.querySelector('.project-count')?.textContent.match(/(\d+) LANGUAGES/)?.[1],
    shareSum: [...document.querySelectorAll('.lang-share')].reduce((a, el) => a + parseInt(el.textContent, 10), 0),
    bars: [...document.querySelectorAll('.lang-bar i')].filter((i) => !['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(i).transform)).length,
  }));
  check('about: every project in the origins map links to its card on the page', origins.rows === 5 && origins.broken.length === 0, JSON.stringify(origins));
  check('about: the origin wires finished drawing after the reveal', origins.wires === 0, JSON.stringify(origins));
  check('about: the Czech half of the motto is marked lang="cs"', origins.motto?.startsWith('Tvoř'), JSON.stringify(origins));
  check('about: the language chart adds up to 100%, its bars finished growing, the projects stat counts its languages', origins.languages > 0 && origins.shareSum === 100 && origins.bars === 0 && Number(origins.stat) === origins.languages, JSON.stringify(origins));

  // External links.
  const external = await page.evaluate(() => [...document.querySelectorAll('a[target="_blank"]')].map((a) => ({
    rel: a.rel, hint: /opens in a new tab/i.test(a.textContent + (a.getAttribute('aria-label') ?? '')), icon: Boolean(a.querySelector('[aria-hidden="true"]')),
  })));
  check('external links: rel="noopener noreferrer", a visible icon and "(opens in a new tab)"', external.length > 0 && external.every((e) => /noopener/.test(e.rel) && /noreferrer/.test(e.rel) && e.hint && e.icon), JSON.stringify(external));

  // Landmarks and headings.
  const structure = await page.evaluate(() => ({
    // A header/footer is a banner/contentinfo landmark only outside main, section, article, aside and nav.
    banners: [...document.querySelectorAll('header')].filter((h) => !h.parentElement.closest('main, section, article, aside, nav')).length,
    navs: [...document.querySelectorAll('nav')].map((n) => n.getAttribute('aria-label')),
    mains: document.querySelectorAll('main').length,
    footers: [...document.querySelectorAll('footer')].filter((f) => !f.parentElement.closest('main, section, article, aside, nav')).length,
    levels: [...document.querySelectorAll('h1, h2, h3, h4')].filter((h) => !h.closest('dialog')).map((h) => Number(h.tagName[1])),
    labelledDivs: [...document.querySelectorAll('div[aria-label], span[aria-label]')].filter((el) => !el.getAttribute('role')).map((el) => el.className),
  }));
  const skips = structure.levels.some((l, i) => i > 0 && l > structure.levels[i - 1] + 1);
  check('structure: one banner, one main, one contentinfo, labelled nav, headings without skipped levels', structure.banners === 1 && structure.mains === 1 && structure.footers === 1 && structure.navs.every(Boolean) && structure.levels[0] === 1 && !skips, JSON.stringify(structure));
  check('structure: no aria-label on div/span without a role', structure.labelledDivs.length === 0, structure.labelledDivs.join(', '));

  // Easter egg dialog by keyboard.
  await page.locator('.explore-link').focus();
  await page.keyboard.type('fsociety');
  const dialog = await page.evaluate(() => {
    const d = document.getElementById('easterEgg');
    const ids = ['aria-labelledby', 'aria-describedby'].map((a) => document.getElementById(d.getAttribute(a)) !== null);
    return { open: d.open, focusInside: d.contains(document.activeElement), ids };
  });
  check('dialog: "fsociety" opens it, focus moves inside, its name/description ids exist', dialog.open && dialog.focusInside && dialog.ids.every(Boolean), JSON.stringify(dialog));
  await page.keyboard.press('Escape');
  const closed = await page.evaluate(() => ({ open: document.getElementById('easterEgg').open, focus: document.activeElement.className }));
  check('dialog: Escape closes it and focus returns to the opener', !closed.open && closed.focus.includes('explore-link'), JSON.stringify(closed));

  check('load: no console errors/warnings, page errors or failed requests', problems.length === 0, problems.join(' | '));
  await page.close();
}

// --- 5: reduced motion ---------------------------------------------------------------------------------
{
  const { page, problems } = await open({ reducedMotion: 'reduce' });
  await page.waitForTimeout(300);
  const smooth = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
  check('reduced motion: scroll-behavior is not smooth', smooth !== 'smooth', smooth);
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => `${a.animationName ?? a.transitionProperty} on ${a.effect?.target?.className}`));
  check('reduced motion: no running animations or transitions after load', running.length === 0, running.slice(0, 6).join(', '));
  const card = page.locator('.contact-card').first();
  await card.hover();
  const moved = await card.evaluate((el) => getComputedStyle(el).transform);
  const wires = await page.evaluate(() => [...document.querySelectorAll('.origin-node')].map((n) => getComputedStyle(n, '::after')).filter((a) => a.display !== 'none' && a.transform !== 'none').length);
  check('reduced motion: hover does not move a contact card, the origin wires are simply there', (moved === 'none' || moved === 'matrix(1, 0, 0, 1, 0, 0)') && wires === 0, `${moved}, ${wires} wires scaled`);
  await axe(page, 'reduced motion');
  check('reduced motion: no console errors', problems.length === 0, problems.join(' | '));
  await page.close();
}

// --- case files ------------------------------------------------------------------------------------------
{
  const { page, problems } = await open({ reducedMotion: 'reduce' });
  const buttons = page.locator('[data-file]');
  const count = await buttons.count();
  const bad = [];
  for (let i = 0; i < count; i += 1) {
    const button = buttons.nth(i);
    await button.focus(); await page.keyboard.press('Enter');
    const state = await page.evaluate((index) => {
      const d = document.getElementById('caseFile');
      const card = document.querySelectorAll('[data-file]')[index].closest('.work-card');
      return { open: d.open, title: document.getElementById('caseFileTitle')?.textContent, cardTitle: card.querySelector('h3').textContent, focusInside: d.contains(document.activeElement), ids: d.querySelectorAll('[id="caseFileTitle"]').length };
    }, i);
    if (i === 0) await axe(page, 'case file open');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('caseFile').open);
    await page.waitForTimeout(50); // let the dialog's close event run before moving on
    const after = await page.evaluate((index) => ({ open: document.getElementById('caseFile').open, back: document.activeElement === document.querySelectorAll('[data-file]')[index] }), i);
    if (!state.open || state.title !== state.cardTitle || !state.focusInside || state.ids !== 1 || after.open || !after.back) bad.push(JSON.stringify({ i, ...state, ...after }));
  }
  check('case files: every OPEN FILE opens its own file, Escape closes it, focus returns', count === 4 && bad.length === 0, `${count} buttons ${bad.join(' | ')}`);
  check('case files: no console errors', problems.length === 0, problems.join(' | '));
  await page.close();
}

// --- 404 page and link-preview meta ------------------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`); });
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()}`));
  await page.goto(`${url}404.html`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const home = await page.evaluate(() => ({ h1: document.querySelector('h1')?.textContent, links: [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')) }));
  check('404: loads cleanly, has a heading and links home', problems.length === 0 && home.h1?.startsWith('Nothing') && home.links.includes('/'), JSON.stringify(home) + problems.join(' | '));
  await axe(page, '404');
  problems.length = 0;
  await page.goto(`${url}devlog/`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const devlog = await page.evaluate(() => ({ posts: document.querySelectorAll('article.post').length, h1: document.querySelectorAll('h1').length, current: document.querySelector('[aria-current="page"]')?.getAttribute('href') }));
  check('devlog: loads cleanly, one h1, posts, marks its nav link current', problems.length === 0 && devlog.posts > 0 && devlog.h1 === 1 && devlog.current === '/devlog/', JSON.stringify(devlog) + problems.join(' | '));
  await axe(page, 'devlog');
  await page.goto(url, { waitUntil: 'load' });
  const meta = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"]')]
    .map((m) => [m.getAttribute('property') ?? m.getAttribute('name') ?? m.rel, m.content ?? m.href])));
  const image = await page.request.get(`${url}og.png`);
  check('meta: canonical, og:title/description/image (absolute) and the image exists', meta.canonical === 'https://filiposakkq.dev/' && meta['og:title'] && meta['og:description'] && /^https:\/\/filiposakkq\.dev\/og\.png$/.test(meta['og:image']) && meta['twitter:card'] === 'summary_large_image' && image.ok(), JSON.stringify(meta));
  await page.close();
}

// --- Czech page (/cs/): same structure as the English one, hreflang both ways, script speaks Czech ------
{
  const shape = () => ({
    lang: document.documentElement.lang,
    canonical: document.querySelector('link[rel="canonical"]')?.href,
    alternates: Object.fromEntries([...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => [l.hreflang, l.href])),
    switchTo: document.querySelector('.lang-switch')?.getAttribute('hreflang'),
    cards: document.querySelectorAll('.work-card').length,
    files: [...document.querySelectorAll('[data-file]')].map((b) => b.dataset.file).join(','),
    templates: [...document.querySelectorAll('template[id^="file-"]')].map((t) => t.id).join(','),
    origins: [...document.querySelectorAll('.origin-to')].map((a) => a.getAttribute('href')).join(','),
    languages: [...document.querySelectorAll('.lang-chart li')].map((li) => li.querySelector('.lang-name').textContent + li.querySelector('.lang-share').textContent + li.querySelectorAll('.where-item').length).join(','),
    updates: document.querySelectorAll('.updates-list li').length,
    h1: document.querySelectorAll('h1').length,
    game: [document.getElementById('project-fsociety00')?.getAttribute('href'), document.getElementById('project-fsociety00')?.getAttribute('hreflang')].join(' '),
  });
  const en = await (async () => { const { page } = await open(); const s = await page.evaluate(shape); await page.close(); return s; })();
  const { page, problems } = await open({ permissions: ['clipboard-read', 'clipboard-write'] });
  await page.goto(`${url}cs/`, { waitUntil: 'load' });
  await scrollThrough(page);
  const cs = await page.evaluate(shape);
  const same = ['cards', 'files', 'templates', 'origins', 'languages', 'updates', 'h1'].filter((k) => en[k] !== cs[k]);
  check('cs: same cards, case files, origins map, language chart and log entries as the English page', same.length === 0, same.map((k) => `${k}: en ${en[k]} / cs ${cs[k]}`).join(' | '));
  const alt = (s) => s.alternates.en === 'https://filiposakkq.dev/' && s.alternates.cs === 'https://filiposakkq.dev/cs/' && s.alternates['x-default'] === 'https://filiposakkq.dev/';
  check('cs: lang="cs", own canonical, hreflang alternates on both pages, header links to the other language', cs.lang === 'cs' && cs.canonical === 'https://filiposakkq.dev/cs/' && alt(cs) && alt(en) && cs.switchTo === 'en' && en.switchTo === 'cs', JSON.stringify({ en, cs }));
  // the game has a Czech page too (fsociety00 phase 10): each page's card opens the game in its own language
  check('cs: the fsociety00 card opens the Czech game, the English card the English one', cs.game === 'https://fsociety.filiposakkq.dev/cs/ cs' && en.game === 'https://fsociety.filiposakkq.dev/ ', `en: ${en.game} / cs: ${cs.game}`);
  await axe(page, 'cs');
  let bad = [];
  for (const button of await page.$$('[data-file]')) {
    await button.click();
    const title = await page.evaluate(() => (document.querySelector('#caseFile').open ? document.querySelector('#caseFileTitle')?.textContent : null));
    if (!title) bad.push(await button.getAttribute('data-file'));
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#caseFile').open);
    await page.waitForTimeout(50);
  }
  check('cs: every case file opens', bad.length === 0, bad.join(', '));
  await page.click('.contact-card-copy-button');
  await page.waitForTimeout(200);
  const status = await page.evaluate(() => ({ status: document.querySelector('#contactStatus')?.textContent, label: document.querySelector('.copy-text')?.textContent }));
  check('cs: the script uses Czech strings (copy status and label)', status.status === 'Jméno na Discordu je zkopírované.' && status.label === 'ZKOPÍROVÁNO ', JSON.stringify(status));
  check('cs: no console errors or failed requests', problems.length === 0, problems.join(' | '));
  await page.close();
}

// --- 6: screenshots ------------------------------------------------------------------------------------
const shots = option('shots');
if (shots) {
  await mkdir(shots, { recursive: true });
  for (const width of [360, 390, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(shots, `main-${width}.png`), fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`layout ${width}px: no horizontal overflow`, overflow <= 0, `${overflow}px`);
    await page.close();
  }
  for (const width of [360, 390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
    await page.goto(`${url}cs/`, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(shots, `main-cs-${width}.png`), fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`layout cs ${width}px: no horizontal overflow`, overflow <= 0, `${overflow}px`);
    await page.close();
  }
}

await browser.close();
server.close();

if (args.includes('--json')) console.log(JSON.stringify(results, null, 2));
else for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.name}${r.ok || !r.detail ? '' : `\n      ${r.detail}`}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
