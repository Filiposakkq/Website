// Refreshes the "What I write in" chart on the main site (index.html and cs/index.html) from GitHub's
// language stats of all the owner's repositories, private ones included. Repository names are printed
// here but never written to the pages.
//
//   node tools/langs.mjs                 fetch with the `gh` CLI (logged in as the owner), rewrite both pages
//   node tools/langs.mjs --dry-run       print the table only, change nothing
//   node tools/langs.mjs --save=FILE     also save the fetched bytes as JSON
//   node tools/langs.mjs --data=FILE     use saved bytes instead of GitHub (no network)
//   node tools/langs.mjs --owner=NAME    another account (default Filiposakkq)
//
// What it writes: the rows of <ol class="lang-chart">, the note under it (<p class="stack-note">) and the
// LANGUAGES / JAZYKŮ number in the projects heading. Shares are rounded so they add up to 100.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../sites/main/public/', import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const owner = args.owner ?? 'Filiposakkq';

// Repositories whose project has a card on the site: repository -> data-accent of the card.
const PROJECTS = { Website: 'fsociety00', Vektra: 'vektra', CyberRoguelite: 'cyber', 'scar-cp2077': 'scar', CrimsonDivinity: 'crimson' };
const PROJECT_NAMES = { fsociety00: 'fsociety00', vektra: 'Vektra', cyber: 'CyberRoguelite', scar: 'S.C.A.R.', crimson: 'Crimson Divinity' };
// Not charted, named in the note instead. Every other language gets a bar.
const SHADERS = ['HLSL', 'GLSL', 'GDShader', 'ShaderLab', 'WGSL'];
const SCRIPTS = ['PowerShell', 'Batchfile', 'Shell'];
const DISPLAY = { Batchfile: 'Batch' };
const shown = (lang) => DISPLAY[lang] ?? lang;

const TEXT = {
  en: {
    file: 'index.html', usedIn: 'used in ', off: 'not on this site', stat: /(\d+)( LANGUAGES)/,
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    note: (shaders, scripts, when) => `Plus ${[shaders.length && `shaders (${shaders.join(', ')})`, scripts.length && `scripts (${scripts.join(', ')})`].filter(Boolean).join(' and ')}, too small to chart. Counted by GitHub in ${when}.`,
    noteOnly: (when) => `Counted by GitHub in ${when}.`,
  },
  cs: {
    file: 'cs/index.html', usedIn: 'použito v: ', off: 'mimo tento web', stat: /(\d+)( JAZYKŮ)/,
    months: ['lednu', 'únoru', 'březnu', 'dubnu', 'květnu', 'červnu', 'červenci', 'srpnu', 'září', 'říjnu', 'listopadu', 'prosinci'],
    note: (shaders, scripts, when) => `K tomu ${[shaders.length && `shadery (${shaders.join(', ')})`, scripts.length && `skripty (${scripts.join(', ')})`].filter(Boolean).join(' a ')}, na graf je jich moc málo. Spočítal GitHub v ${when}.`,
    noteOnly: (when) => `Spočítal GitHub v ${when}.`,
  },
};

function fetchBytes() {
  const gh = (...a) => JSON.parse(execFileSync('gh', a, { encoding: 'utf8' }));
  const repos = gh('repo', 'list', owner, '--limit', '200', '--json', 'name,isFork').filter((r) => !r.isFork).map((r) => r.name);
  return Object.fromEntries(repos.map((name) => [name, gh('api', `repos/${owner}/${name}/languages`)]));
}

const perRepo = args.data ? JSON.parse(readFileSync(args.data, 'utf8')) : fetchBytes();
if (args.save) writeFileSync(args.save, JSON.stringify(perRepo, null, 2) + '\n');

const totals = new Map();
const usedBy = new Map();
for (const [repo, langs] of Object.entries(perRepo)) {
  for (const [lang, bytes] of Object.entries(langs)) {
    totals.set(lang, (totals.get(lang) ?? 0) + bytes);
    if (PROJECTS[repo]) usedBy.set(lang, new Set([...(usedBy.get(lang) ?? []), PROJECTS[repo]]));
  }
}
const order = Object.values(PROJECTS);
const byBytes = ([, a], [, b]) => b - a;
const charted = [...totals].filter(([lang]) => !SHADERS.includes(lang) && !SCRIPTS.includes(lang)).sort(byBytes);
const shaders = [...totals].filter(([lang]) => SHADERS.includes(lang)).sort(byBytes).map(([lang]) => shown(lang));
const scripts = [...totals].filter(([lang]) => SCRIPTS.includes(lang)).sort(byBytes).map(([lang]) => shown(lang));
if (!charted.length) throw new Error('no languages found');

// Largest remainder: whole percents that add up to exactly 100.
const sum = charted.reduce((a, [, b]) => a + b, 0);
const exact = charted.map(([, b]) => (b / sum) * 100);
const shares = exact.map(Math.floor);
exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - shares.reduce((a, b) => a + b, 0)).forEach(([, i]) => { shares[i] += 1; });

console.log(`${Object.keys(perRepo).length} repositories: ${Object.keys(perRepo).join(', ')}`);
console.table(charted.map(([lang, bytes], i) => ({ language: shown(lang), bytes, share: `${shares[i]}%`, on_site: order.filter((k) => usedBy.get(lang)?.has(k)).map((k) => PROJECT_NAMES[k]).join(', ') || '-' })));
console.log(`shaders: ${shaders.join(', ') || '-'}; scripts: ${scripts.join(', ') || '-'}`);
if (args['dry-run']) process.exit(0);

const now = new Date();
const max = charted[0][1];
for (const t of Object.values(TEXT)) {
  const file = root + t.file;
  let s = readFileSync(file, 'utf8');
  const crlf = s.includes('\r\n');
  s = s.replace(/\r\n/g, '\n');
  const rows = charted.map(([lang, bytes], i) => {
    const used = order.filter((k) => usedBy.get(lang)?.has(k));
    const where = used.length
      ? `<span class="sr-only">${t.usedIn}</span>` + used.map((k) => `<span class="where-item" data-accent="${k}">${PROJECT_NAMES[k]}</span>`).join('<span class="sr-only">, </span>')
      : `<span class="where-off">${t.off}</span>`;
    return `            <li style="--v: ${(bytes / max).toFixed(3)}; --i: ${i}"><span class="lang-name">${shown(lang)}</span><span class="lang-bar" aria-hidden="true"><i></i></span><span class="lang-share">${shares[i]}%</span><span class="lang-where">${where}</span></li>`;
  });
  const when = `${t.months[now.getMonth()]} ${now.getFullYear()}`;
  const note = shaders.length || scripts.length ? t.note(shaders, scripts, when) : t.noteOnly(when);
  const replace = (re, to, what) => { if (!re.test(s)) throw new Error(`${t.file}: ${what} not found`); s = s.replace(re, to); };
  replace(/(<ol class="lang-chart">\n)[\s\S]*?(\n\s*<\/ol>)/, (_, a, b) => a + rows.join('\n') + b, 'the lang-chart list');
  replace(/(<p class="stack-note">)[^<]*(<\/p>)/, (_, a, b) => a + note + b, 'the stack-note');
  replace(new RegExp(`(<span class="project-count">[^\\n]*?)${t.stat.source}`), (_, a, n, rest) => a + String(charted.length).padStart(2, '0') + rest, 'the languages stat');
  writeFileSync(file, crlf ? s.replace(/\n/g, '\r\n') : s);
  console.log(`wrote ${t.file}`);
}
