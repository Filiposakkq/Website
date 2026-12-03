// The developer console's scene jumps and full-screen previews (localhost and preview hostnames only; loaded by
// js/dev/panel.js). Every route first does the same as a reboot: abort the run (a fresh session), clear the screen and
// the overlays, then starts its scene with the right preconditions. Adding a scene is one entry in SCENES.

import { TRACE } from '../story-data/constants.js';
import { closeModal } from '../modals.js';

/**
 * Scene jumps (the JUMP TO group). `trusted` is the route the case file is set to; `beforeChoice` scenes leave the
 * choice to the story; `board: false` keeps the CASE FILE button hidden (the story reveals it in the intro; every later
 * scene and preview has it).
 * `run(ctx)` starts the scene; ctx: { deps, trusted, lethalTrace(secs) }.
 */
export const SCENES = [
  { id: 'boot', label: 'BIOS / INTRO', description: 'The full startup from the beginning.', beforeChoice: true, board: false,
    run: ({ deps }) => deps.startStory() },
  { id: 'intro', label: 'STORY INTRO', description: 'The transmission, without the BIOS.', beforeChoice: true, board: false,
    run: ({ deps }) => deps.startStory({ from: 'intro' }) },
  { id: 'trust-choice', label: 'TRUST CHOICE', description: '"who do you trust?" with a pending trace.', beforeChoice: true,
    run: ({ deps }) => {
      deps.createTrace(TRACE.start, 'running').dock();
      return deps.startStory({ from: 'trust' });
    } },
  { id: 'puzzle', label: 'LEVEL 01 // PUZZLE', description: 'Straight to the terminal puzzle (trusted unknown).',
    run: (ctx) => puzzle(ctx) },
  { id: 'puzzle-watcher', label: 'LEVEL 01 // WATCHER ROUTE', description: 'The watcher branch and its isolation decision.', trusted: 'watcher',
    run: (ctx) => puzzle(ctx) },
  { id: 'board', label: 'CASE FILE BOARD', description: 'The puzzle with the evidence board open.',
    // the board comes a moment after the jump: if the console was opened again meanwhile, the board would cover it
    run: (ctx) => puzzle(ctx, () => { if (!document.querySelector('dialog.developer-panel[open]')) ctx.deps.caseFile.open(); }) },
  { id: 'ending', label: 'GHOST SEQUENCE', description: 'The unlock flow and the ghost sequence.',
    run: ({ deps, trusted, lethalTrace }) => {
      deps.audio.setScene('ghost');
      lethalTrace(TRACE.afterTrust);
      return deps.startStory({ from: 'unlock', state: { trusted } });
    } },
  { id: 'identity', label: 'MR. ROBOT REVEAL', description: 'The identity reveal and dialogue.',
    run: ({ deps, trusted }) => deps.startStory({ from: 'reveal', state: { trusted } }) },
  { id: 'traced', label: 'TRACED // GAME OVER', description: 'The puzzle with a 3-second trace: the full TRACED sequence.',
    run: (ctx) => puzzle(ctx, null, 3) },
  { id: 'locked-out', label: 'GAME OVER // LOCKED OUT', description: 'The shutdown overlay and panel for three wrong keys.',
    run: ({ deps, lethalTrace }) => deps.gameOver(lethalTrace(TRACE.afterTrust), 'LOCKED OUT') },
  { id: 'compromised', label: 'GAME OVER // COMPROMISED', description: 'The panel for the watcher route abort.', trusted: 'watcher',
    run: ({ deps, lethalTrace }) => deps.gameOver(lethalTrace(TRACE.afterTrust), 'SESSION COMPROMISED') },
];

/** Full-screen previews that play over the game (the PLAY ANIMATION group; phase 7.3 adds the isolated stage). */
export const SCREEN_PREVIEWS = [
  { id: 'logo', label: 'FSOCIETY WORDMARK', description: 'Replay the logo reveal.',
    run: ({ deps }) => deps.logo(['FSOCIETY']) },
  { id: 'ghosted', label: 'GHOSTED STAMP', description: 'The erased-user transformation.',
    run: async ({ deps }) => {
      const { audio, line, wait, reveal, screen } = deps;
      audio.setScene('ghost');
      const row = line('4097  ████████     PENDING', 'pending-record warn');
      audio.play('ghost-scan');
      await wait(900);
      audio.play('ghosted-stamp');
      reveal.stampGhosted(row);
      screen.classList.add('ghosted-hit');
      audio.play('glitch-rgb');
      await wait(700);
      screen.classList.remove('ghosted-hit');
    } },
  { id: 'glitches', label: 'GLITCH SUITE', description: 'The five screen glitches in a row.',
    run: async ({ deps }) => { for (const effect of ['rgb', 'slice', 'roll', 'invert', 'zoom']) await deps.gfx(effect); } },
  { id: 'takeover', label: 'WATCHER TAKEOVER', description: 'The watcher closing the guest session.', trusted: 'watcher',
    run: async ({ deps, lethalTrace }) => {
      deps.audio.setScene('puzzle');
      const trace = lethalTrace(TRACE.takeover);
      await deps.watcherTakeover(trace);
      trace.halt(true);
    } },
  { id: 'shutdown', label: 'CRT SHUTDOWN', description: 'The shutdown overlay and the reboot controls.',
    run: ({ deps }) => deps.gameOver({ halt() {} }, 'DEVELOPER SHUTDOWN TEST') },
];

const ROUTES = new Map([...SCENES, ...SCREEN_PREVIEWS].map((route) => [route.id, route]));

// The Level 01 shell with a lethal trace; `then` runs once the shell is waiting (e.g. open the board).
async function puzzle({ deps, trusted, lethalTrace }, then = null, secs = TRACE.afterTrust) {
  deps.audio.setScene('puzzle');
  deps.line(`LOCAL TEST ROUTE // LEVEL 01 // ${trusted.toUpperCase()}`, 'dim');
  lethalTrace(secs);
  const level = deps.runLevel(trusted);
  then?.();
  if (await level) await deps.startStory({ from: 'unlock', state: { trusted } });
}

/**
 * @param {object} deps  from story.js (see installDeveloperMenu there)
 * @returns {(id: string) => Promise<void>}
 */
export function createDeveloperRoutes(deps) {
  const { beginSession, out, screen, audio, caseFile, createTrace, closePrompt } = deps;
  const byId = (id) => document.getElementById(id);

  return async function runDeveloperRoute(id) {
    const route = ROUTES.get(id);
    if (!route) throw new Error(`unknown developer route "${id}"`);
    beginSession('developer route'); // stops the previous run completely, with a fresh session and skip state
    await Promise.resolve();
    closePrompt();
    closeModal(byId('launch'));
    closeModal(byId('powerPanel'));
    out.replaceChildren();
    byId('hud')?.remove();
    byId('traceVignette')?.remove();
    document.querySelectorAll('.elliot-echo, .ghost-sequence, .breach-sequence, .identity-surge, .hello-flight-layer')
      .forEach((element) => element.remove());
    screen.classList.remove('shutdown', 'intrusion', 'boot-entry', 'recovering', 'ghosted-hit', 'identity-lock');
    screen.style.opacity = '1';
    document.body.classList.remove('powering-down');
    byId('shutdownSequence').hidden = true;
    const trusted = route.trusted ?? 'unknown';
    if (route.beforeChoice) caseFile.start();
    else {
      caseFile.start(trusted);
      caseFile.chooseTrust(trusted);
    }
    if (route.board !== false) caseFile.makeAvailable();
    audio.setScene(id === 'boot' ? 'boot' : 'story');
    const lethalTrace = (seconds) => {
      const trace = createTrace(seconds, 'lethal');
      trace.dock();
      return trace;
    };
    await route.run({ deps, trusted, lethalTrace });
  };
}
