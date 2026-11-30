#!/usr/bin/env node
// Fails when the fsociety00 stylesheet animates anything other than `transform` and `opacity`.
//
//   node tools/check-animations.mjs              lint sites/fsociety00/public/styles.css
//   node tools/check-animations.mjs --list       also print every @keyframes with the properties it animates
//   node tools/check-animations.mjs path/to.css  lint another file
//
// Rules (CLAUDE.md "Animate only transform and opacity"):
// * inside @keyframes only `transform`, `opacity` and the per-keyframe `animation-timing-function` may appear
//   (`visibility` is allowed too: it is a discrete switch, it does not repaint per frame);
// * `transition` / `transition-property` may only name `transform`, `opacity`, `visibility` (or be `none`).
//   `transition: all` is an error.
// A property that is *set* (not animated) on a class toggle is fine: an instant change is not an animation.
// Exit code 1 on any problem.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const list = args.includes('--list');
const file = args.find((arg) => !arg.startsWith('--')) || resolve(here, '../sites/fsociety00/public/styles.css');

const KEYFRAME_OK = new Set(['transform', 'opacity', 'visibility', 'animation-timing-function']);
const TRANSITION_OK = new Set(['transform', 'opacity', 'visibility', 'none']);

const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
const lineOf = (index) => css.slice(0, index).split('\n').length;

/** Returns the index of the brace that closes the block opened at `open`. */
function blockEnd(open) {
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) return i;
  }
  return css.length;
}

const problems = [];
const keyframes = [];

for (const match of css.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
  const open = match.index + match[0].length - 1;
  const body = css.slice(open + 1, blockEnd(open));
  const props = new Set([...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]));
  keyframes.push({ name: match[1], line: lineOf(match.index), props: [...props] });
  for (const prop of props) {
    if (!KEYFRAME_OK.has(prop)) problems.push(`${lineOf(match.index)}: @keyframes ${match[1]} animates \`${prop}\``);
  }
}

for (const match of css.matchAll(/(?:^|[;{\s])(transition(?:-property)?)\s*:\s*([^;}]+)/g)) {
  const [, prop, value] = match;
  const at = match.index + match[0].indexOf(prop);
  for (const part of value.split(',')) {
    const name = part.trim().split(/\s+/)[0];
    if (!name) continue;
    if (prop === 'transition' && /^[\d.]/.test(name)) continue; // a bare duration: "transition: 200ms" means all
    if (!TRANSITION_OK.has(name)) problems.push(`${lineOf(at)}: ${prop} names \`${name}\``);
  }
  if (prop === 'transition' && /^\s*[\d.]+m?s\b/.test(value)) problems.push(`${lineOf(at)}: transition without a property (means all)`);
}

if (list) {
  for (const k of keyframes) console.log(`${String(k.line).padStart(5)}  ${k.name.padEnd(28)} ${k.props.join(', ')}`);
  console.log('');
}
console.log(`${keyframes.length} @keyframes checked in ${file}`);
if (problems.length) {
  for (const problem of problems) console.log(`  ${problem}`);
  console.log(`FAIL: ${problems.length} animated propert${problems.length === 1 ? 'y' : 'ies'} other than transform/opacity`);
  process.exit(1);
}
console.log('OK: only transform and opacity are animated');
