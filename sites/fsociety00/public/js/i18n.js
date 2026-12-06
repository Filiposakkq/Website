// The language of the game (phase 10). One code base serves the English page (`/`) and the Czech page (`/cs/`):
// the page's `<html lang>` picks the language once, at load. Text is keyed by its English wording (gettext style):
//
//   t('trace request failed.')                       -> 'trace request failed.' | 'trasování selhalo.'
//   t('relays: {n} / {total}', { n: 2, total: 4 })   -> placeholders are filled in both languages
//   tn(n, '{n} record', '{n} records')               -> Czech has three plural forms (1 / 2-4 / 5+)
//
// The Czech table (`i18n/cs.js`) is loaded only on the Czech page. A missing entry there shows the English text and
// warns once (`[i18n] missing cs: ...`; the smoke test fails on it). The story constructors in story-data/dsl.js
// translate their own literal text, so the story files keep their English inline. Commands stay English (owner
// decision 2026-12-06); what else stays English is listed in docs/overhaul/phase-10-czech.md.
// DOM-free: in Node (tools) the language is `FSOC_LANG` or English.

const requested = globalThis.document?.documentElement?.lang ?? globalThis.process?.env?.FSOC_LANG ?? 'en';

/** `'cs'` on the Czech page, otherwise `'en'`. */
export const LANG = String(requested).toLowerCase().startsWith('cs') ? 'cs' : 'en';

const table = LANG === 'cs' ? (await import('./i18n/cs.js')).CS : null;

const used = new Set();
const missed = new Set();

function lookup(key) {
  used.add(key);
  if (!table) return undefined;
  const value = table[key];
  if (value === undefined && !missed.has(key)) {
    missed.add(key);
    console.warn(`[i18n] missing cs: ${key}`);
  }
  return value;
}

const fill = (text, vars) => (vars
  ? text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match))
  : text);

/** The text in the page's language. `vars` fills `{name}` placeholders. */
export function t(english, vars) {
  return fill(lookup(english) ?? english, vars);
}

/** Czech plural form index: 1 -> 0, 2-4 -> 1, everything else (0, 5+, fractions) -> 2. */
export const czechPluralIndex = (n) => (n === 1 ? 0 : n >= 2 && n <= 4 && Number.isInteger(n) ? 1 : 2);

/**
 * A counted phrase. The key is `one|other` (the two English forms); the Czech entry is an array of three forms.
 * `{n}` is always filled with `n`.
 */
export function tn(n, one, other, vars) {
  const value = lookup(`${one}|${other}`);
  const text = Array.isArray(value) ? value[czechPluralIndex(n)] : n === 1 ? one : other;
  return fill(text, { n, ...vars });
}

/** Translates a string literal that contains a letter; anything else (numbers, '...', functions) passes through. */
export const tx = (value) => (typeof value === 'string' && /[A-Za-z]/.test(value) ? t(value) : value);

/** Every key looked up so far (tools: `validate-story` checks them against the Czech table). */
export const usedKeys = () => [...used];
