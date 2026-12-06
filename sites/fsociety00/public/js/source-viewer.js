// The `source <file>` viewer (phase 9.3, extra 5): a pager over the real page source inside the terminal, with line
// numbers and a light tint. The key layers are redacted (█) until the player has found that layer through the normal
// path (owner decision 2026-11-30). Redaction is done on the fetched text BEFORE anything reaches the DOM, so the
// value cannot be selected, copied or inspected from the viewer while it is hidden (the real page source still has
// it: that is the puzzle). Pure helpers (redact, tint) are tested by tools/validate-story.mjs.

import { t, tn } from './i18n.js';

/** Replaces the second group of every `rules` match with █ of the same length. */
export function redact(text, rules) {
  return rules.reduce((out, rule) => out.replace(rule, (_match, before, value) => before + '█'.repeat(value.length)), text);
}

const JS_WORDS = /\b(?:export|import|from|const|let|function|return|if|else|for|of|new|await|async|class|this)\b/g;

/**
 * Splits one source line into [text, cls] tokens (cls '' = plain). Tiny on purpose: comments, strings, tags/attributes
 * (HTML), properties (CSS) and keywords (JS).
 */
export function tint(line, kind) {
  const rules = [
    ['src-comment', kind === 'html' ? /<!--.*?(?:-->|$)/g : /\/\*.*?(?:\*\/|$)|\/\/.*$/g],
    ['src-string', /"[^"]*"|'[^']*'|`[^`]*`/g],
    ...(kind === 'html' ? [['src-tag', /<\/?[a-zA-Z][\w-]*|\/?>/g], ['src-attr', /\s[a-zA-Z-]+(?==)/g]] : []),
    ...(kind === 'css' ? [['src-prop', /(?:^|\s)--?[a-zA-Z][\w-]*(?=\s*:)/g]] : []),
    ...(kind === 'js' ? [['src-key', JS_WORDS]] : []),
  ];
  const marks = []; // [start, end, cls], first rule wins where they overlap
  for (const [cls, rule] of rules) {
    for (const match of line.matchAll(rule)) {
      const start = match.index;
      const end = start + match[0].length;
      if (end > start && !marks.some(([s, e]) => start < e && end > s)) marks.push([start, end, cls]);
    }
  }
  marks.sort((a, b) => a[0] - b[0]);
  const tokens = [];
  let at = 0;
  for (const [start, end, cls] of marks) {
    if (start > at) tokens.push([line.slice(at, start), '']);
    tokens.push([line.slice(start, end), cls]);
    at = end;
  }
  if (at < line.length) tokens.push([line.slice(at), '']);
  return tokens;
}

/**
 * Opens the pager. Resolves when it closes (q, Escape, [CLOSE], the session aborting, or `signal`: the trace ran out).
 * @param {{ name: string, text: string, session: { onAbort: (fn: () => void) => void }, signal?: AbortSignal,
 *   returnFocus?: () => void }} options  `text` must already be redacted
 */
export function openSourceViewer({ name, text, session, signal, returnFocus = () => {} }) {
  const kind = name.endsWith('.css') ? 'css' : name.endsWith('.js') ? 'js' : 'html';
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const viewer = document.createElement('div');
  viewer.className = 'source-viewer';
  const header = document.createElement('div');
  header.className = 'source-header';
  const title = document.createElement('span');
  title.textContent = tn(lines.length, 'SOURCE :: {name} :: {n} line', 'SOURCE :: {name} :: {n} lines', { name });
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'source-close';
  close.textContent = t('[ CLOSE ]');
  header.append(title, close);
  const body = document.createElement('div');
  body.className = 'source-body';
  body.setAttribute('role', 'region');
  body.setAttribute('aria-label', tn(lines.length, 'Source of {name}, {n} line. q or Escape closes it.', 'Source of {name}, {n} lines. q or Escape closes it.', { name }));
  body.tabIndex = 0;
  const width = String(lines.length).length;
  const fragment = document.createDocumentFragment();
  lines.forEach((source, index) => {
    const row = document.createElement('div');
    row.className = source.includes('[!]') ? 'source-line source-clue' : 'source-line'; // a margin note (phase 9.4)
    const number = document.createElement('span');
    number.className = 'source-number';
    number.setAttribute('aria-hidden', 'true');
    number.textContent = String(index + 1).padStart(width, ' ');
    row.appendChild(number);
    for (const [part, cls] of tint(source, kind)) {
      if (!cls && !part.includes('█')) { row.append(part); continue; }
      const span = document.createElement('span');
      span.className = part.includes('█') ? `${cls} src-redacted`.trim() : cls;
      span.textContent = part;
      row.appendChild(span);
    }
    fragment.appendChild(row);
  });
  body.appendChild(fragment);
  viewer.append(header, body);
  document.body.appendChild(viewer);
  body.focus();

  return new Promise((resolve) => {
    let open = true;
    const finish = () => {
      if (!open) return;
      open = false;
      viewer.remove();
      returnFocus();
      resolve();
    };
    close.addEventListener('click', finish);
    viewer.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' || event.key === 'q') {
        event.preventDefault();
        finish();
      }
    });
    session.onAbort(finish);
    if (signal?.aborted) finish();
    else signal?.addEventListener('abort', finish, { once: true });
  });
}
