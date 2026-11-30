// The developer console's state inspector (phase 7.5): a read-only view of the live game, refreshed 4 times a second
// while the console is open (the timer stops when it closes), plus a few dev-only setters that call the same public
// methods the game uses. Everything is read through explicit accessors handed over by story.js; no window globals.

import { EVIDENCE } from '../story-data/evidence.js';
import { formatClock } from '../util.js';

/**
 * @param {object} deps  story.js's developer deps: getEngine, getTrace, getSession, getPace, caseFile, audio
 * @param {(id: string) => Promise<void>} runRoute  the console's scene jumps (to force a trust route)
 * @param {(tag: string, className?: string, text?: string) => HTMLElement} el
 */
export function buildInspector(deps, runRoute, el) {
  const section = el('section', 'developer-group developer-inspector');
  const table = el('dl', 'developer-state');
  const rows = new Map();
  const row = (name) => {
    if (!rows.has(name)) {
      const dd = el('dd');
      table.append(el('dt', '', name), dd);
      rows.set(name, dd);
    }
    return rows.get(name);
  };

  function read() {
    const engine = deps.getEngine()?.getState() ?? null;
    const trace = deps.getTrace();
    const snap = deps.caseFile.snapshot();
    const evidence = Object.entries(snap.evidence);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    return {
      STORY: engine ? `${engine.pointer.segment ?? '—'} @ ${engine.pointer.label ?? '—'} (#${engine.pointer.index})` : '—',
      TRUSTED: engine?.trusted ?? '—',
      TRACE: trace ? `${formatClock(trace.left())} // ${trace.mode()} // x${trace.speed()} ${trace.isRunning() ? 'running' : 'stopped'}` : 'none',
      'CASE ROUTE': snap.route || '—',
      EVIDENCE: evidence.length ? evidence.map(([id, state]) => `${id}:${state}`).join('  ') : 'none',
      HINTS: String(snap.hintsUsed),
      'FAILED KEYS': String(snap.failedUnlocks),
      'AUDIO SCENE': deps.audio.scene(),
      SKIPPING: deps.getPace().isSkipping() ? 'yes' : 'no',
      'SESSION HANDLES': String(deps.getSession().pending()),
      MOTION: `${reduced ? 'reduced (system)' : 'full'}${document.body.classList.contains('quiet-motion') ? ' // quiet-motion' : ''}`,
      QUALITY: document.body.classList.contains('perf-lite') ? 'perf-lite' : 'full',
    };
  }
  const refresh = () => { for (const [name, value] of Object.entries(read())) row(name).textContent = value; };

  // dev-only setters, through the game's own public methods
  const setters = el('div', 'developer-chips');
  const secs = el('input', 'developer-number');
  secs.type = 'number';
  secs.min = '0';
  secs.value = '90';
  secs.setAttribute('aria-label', 'Trace seconds');
  const button = (label, onClick) => {
    const node = el('button', 'developer-chip', label);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  };
  setters.append(
    secs,
    button('SET TRACE', () => { deps.getTrace()?.set(Number(secs.value)); refresh(); }),
    button('GRANT EVIDENCE', () => {
      // what the player can reach without a decrypt: every directly found record of this route, every scan tier
      for (const item of EVIDENCE) deps.caseFile.discover(item.id, 'developer console');
      for (let tier = 0; tier < 4; tier++) deps.caseFile.scan();
      refresh();
    }),
    button('ROUTE: UNKNOWN', () => { void runRoute('puzzle'); }),
    button('ROUTE: WATCHER', () => { void runRoute('puzzle-watcher'); }),
  );

  section.append(el('h3', 'developer-group-title', 'LIVE STATE (4x/s while open)'), table,
    el('p', 'developer-note', 'DEV ONLY: setters call the same methods the game uses.'), setters);
  refresh();
  const timer = setInterval(refresh, 250);
  return { section, stop: () => clearInterval(timer), refresh };
}
