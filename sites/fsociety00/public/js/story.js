import { startTrace } from './trace.js';
import { createTraceSound } from './trace-sound.js';
import { createLevel01, revealLevel01SourcePart } from './level01.js';
import { createSession, isAbortError, swallowAbort } from './session.js';
import { createPace } from './pace.js';
import { createEngine } from './engine.js';
import { createOutput } from './output.js';
import { createSkipControl } from './skip-control.js';
import { createGhost } from './ghost.js';
import { createGameContext } from './context.js';
import { createTerminal } from './tty.js';
import { installDeveloperMenu, isLocalDevelopment } from './developer-menu.js';
import { startPerfMonitor } from './perf.js';
import { createAudioController } from './audio.js';
import { createCaseFile } from './casefile.js';
import { createBoardCommands } from './board-commands.js';
import { createRain } from './rain.js';
import { chooseOption } from './story-choices.js';
import { story as storyData } from './story-data/index.js';
import { VOICES } from './story-data/voices.js';
import { createScreenFx } from './fx-screen.js';
import { createLogo } from './logo.js';
import { createEndings } from './endings.js';
import { createReveal } from './reveal.js';
import { lockModal, openModal } from './modals.js';
import { createPowerUi } from './power-ui.js';

const out = document.getElementById('output');
const screen = document.getElementById('screen');
const promptLine = document.getElementById('promptLine');
const skipHint = document.getElementById('skipHint');
const launch = document.getElementById('launch');
const powerPanel = document.getElementById('powerPanel');
const shutdownSequence = document.getElementById('shutdownSequence');
const srAnnouncer = document.getElementById('srAnnouncer');
const audio = createAudioController();
// The rain reacts to prefers-reduced-motion / body.quiet-motion changes by itself (see rain.js).
const rain = createRain(document.getElementById('rain'));
const setRain = (opacity, immediate = false) => rain.setOpacity(opacity, immediate);
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const ambientIntervals = new Set();

const motionReduced = () => motionPreference.matches || document.body.classList.contains('quiet-motion');
let activeTrace = null;
const caseFile = createCaseFile({
  trigger: document.getElementById('caseTrigger'),
  getTraceLeft: () => activeTrace?.left() ?? null,
  setTraceLeft: (secs) => activeTrace?.set(secs),
  getTraceMode: () => activeTrace?.mode() ?? null,
  audio,
});
// `mode` is the trace policy (trace.js): the story data starts it `running` (it cannot expire) and turns it
// `lethal` after the trust choice. Code that jumps straight into the puzzle asks for `lethal`.
const createTrace = (seconds, mode = 'running') => {
  activeTrace?.halt(true);
  audio.play('trace-appear');
  const traceSound = createTraceSound(audio);
  rain.setIntensity(1.3);
  // The rain speeds up as the trace runs down (phase 5.4); game over stops it (endings.js), a new run resets it.
  const onSecond = (secs) => {
    traceSound(secs);
    rain.setIntensity(secs <= 60 ? 2.4 : secs <= 120 ? 1.8 : 1.3);
  };
  activeTrace = startTrace(seconds, { session, mode, onSecond });
  return activeTrace;
};
// The board's command line (phase 4b.3). It waits on whichever session is current, so a reboot cancels its jobs.
caseFile.attachCommands(createBoardCommands({
  caseFile,
  audio,
  session: { sleep: (ms) => session.sleep(ms) },
  motionReduced,
  getTrace: () => activeTrace,
}));
document.body.classList.toggle('quiet-motion', motionPreference.matches);
motionPreference.addEventListener('change', () => {
  document.body.classList.toggle('quiet-motion', motionPreference.matches);
});

// One session per run of the story (see session.js). Aborting it stops every timer, sleep and
// listener the run started, so a reboot or developer jump cannot leak into the next run. Each session has its
// own pace (skip / reduced motion), engine and skip control, built by prepareRun().
let session = createSession();
let pace = createPace({ session, motionReduced });
let engine = null;
let skipControl = null;

function prepareRun() {
  skipControl = createSkipControl({ element: skipHint, session });
  engine = createEngine({
    story: storyData,
    host: engineHost,
    session,
    pace,
    events: { onSegment: skipControl.onSegment, onSkip: skipControl.onSkip },
  });
  skipControl.attach(engine);
  output.reset();
}

const isSkipping = () => pace.isSkipping();

// Everything sleeps through the *current* session, so aborting it wakes every awaiting chain at once.
const sleep = (ms) => pace.sleep(ms);
const wait = (ms) => pace.wait(ms);
const scroll = () => window.scrollTo(0, document.body.scrollHeight);
const terminal = createTerminal({
  out,
  promptLine,
  scroll,
  onKeyPress: (key) => audio.play(key === 'Enter' ? 'command-submit' : 'key-tick'),
  // phase 9.1: the quick-action bar on touch devices; `?quickbar=1` shows it on developer hosts for desktop testing
  quickBar: matchMedia('(pointer: coarse)').matches
    || (isLocalDevelopment() && new URLSearchParams(location.search).get('quickbar') === '1'),
});
const { abort: ttyAbort, close: closePrompt } = terminal;
// Rejects with the abort error when the session aborts mid-prompt (no leaked promise).
const readCommand = (options) => terminal.readCommand({ ...options, signal: session.signal });
const sessionTerminal = { readCommand, abort: ttyAbort, close: closePrompt };

lockModal(launch);
lockModal(powerPanel);

function stopAmbient() {
  ambientIntervals.forEach((id) => session.clearInterval(id));
  ambientIntervals.clear();
}

// Removes the transient overlays and effect classes a run may leave behind when it is cut short.
function sweepStage() {
  document.querySelectorAll('.elliot-echo, .ghost-sequence, .breach-sequence, .identity-surge, .hello-flight-layer')
    .forEach((element) => element.remove());
  screen.classList.remove('glitch', 'flash', 'g-rgb', 'g-slice', 'g-roll', 'g-invert', 'g-zoom', 'intrusion',
    'identity-lock', 'ghosted-hit', 'elliot-present', 'boot-entry', 'shutdown');
  fx.reset();
  rain.setIntensity(1);
  srAnnouncer.replaceChildren();
  shutdownSequence.hidden = true;
  screen.style.opacity = '1';
}

// What has to stop when a session aborts.
function armSession(target) {
  target.onAbort(() => {
    closePrompt();
    activeTrace?.halt(true);
    activeTrace = null;
    stopAmbient();
    caseFile.close();
    // Cues and the voice clip stop at once; the bed fades out smoothly (a reboot must not leave sound behind).
    audio.stopAll({ beds: false });
    audio.setScene('idle');
    sweepStage();
  });
}

function beginSession(reason) {
  session.abort(reason);
  session = createSession();
  pace = createPace({ session, motionReduced });
  armSession(session);
  prepareRun();
}
armSession(session);

// Output primitives (line, type, say, bar, klog, svc, ...) live in output.js. Screen readers hear finished lines
// only (see output.js); the engine says which segments are decorative.
const output = createOutput({
  out,
  announcer: srAnnouncer,
  audio,
  getPace: () => pace,
  motionReduced,
  isAnnouncing: () => engine?.announces() ?? true,
  voices: VOICES,
});
const {
  line, type, bar, klog, svc, memtest, probe, cmd, typingFor, say, helloSlots,
} = output;

// Screen effects, the logo, the two failure endings and the identity reveal live in their own modules.
const fx = createScreenFx({ out, screen, audio, getPace: () => pace, motionReduced, setRain });
const { gfx, flash, staticBurst, corrupt, blackout, glitchHello } = fx;
const logo = createLogo({
  out, audio, getSession: () => session, wait, motionReduced, scroll,
  onAmbient: (id) => ambientIntervals.add(id),
});
const { gameOver, watcherTakeover } = createEndings({
  screen, line, audio, wait, caseFile, closePrompt, stopAmbient, setRain, openModal,
  runSequence: (nodes, options) => runSequence(nodes, options),
  getSession: () => session,
  cascade: (ms) => fx.cascade(ms),
});
const reveal = createReveal({
  out, screen, audio, getSession: () => session, sleep, motionReduced, setRain, gfx, staticBurst, scroll, helloSlots,
});

/**
 * Runs a short story-data sequence (the TRACED game over, phase 6) with its own engine on the current session and
 * pace, so a reboot aborts it and the skip control follows it while it plays. `extras` adds host methods for its
 * `run` nodes (the rest of the engine host is inherited, getters stay lazy).
 */
async function runSequence(nodes, { id, skippable = false, extras = {} }) {
  const host = Object.assign(Object.create(engineHost), extras);
  const sequence = createEngine({
    story: { segments: [{ id, skippable, nodes }] },
    host,
    session,
    pace,
    events: { onSegment: skipControl.onSegment, onSkip: skipControl.onSkip },
  });
  skipControl.attach(sequence);
  try {
    await sequence.run();
  } finally {
    skipControl.attach(engine);
  }
}

// Level 01's shell: resolves true when sdb9 was unlocked, false when the game is over (trace, lock-out, abort).
const runLevel = (trusted) => level01()(activeTrace, trusted);

// What the narrative engine can do on screen. Everything visible goes through here (engine.js never touches the DOM).
const engineHost = {
  line,
  type,
  say: (text, options) => say(text, options),
  typingFor,
  cmd,
  bar,
  klog,
  svc,
  memtest,
  probe,
  wait: (ms) => wait(ms),
  sfx: (cue, params) => audio.play(cue, params),
  setScene: (name) => audio.setScene(name),
  gfx: (name) => gfx(name),
  flash: () => flash(),
  staticBurst: (ms) => staticBurst(ms),
  corrupt: (rounds) => corrupt(rounds),
  blackout: (ms) => blackout(ms),
  setRain: (opacity, immediate) => setRain(opacity, immediate),
  logo: (words) => logo(words),
  wipe: () => fx.wipe([...out.children]),
  trace: (action) => {
    switch (action.do) {
      case 'start': createTrace(action.secs, action.mode ?? 'running'); break;
      case 'dock': activeTrace?.dock(); break;
      case 'boost': activeTrace?.boost(action.rate); break;
      case 'slow': activeTrace?.slow(); break;
      case 'set': activeTrace?.set(action.secs); break;
      case 'mode':
        activeTrace?.setMode(action.mode);
        if (action.mode === 'lethal') audio.play('trace-start');
        break;
      case 'close': activeTrace?.close(); break;
      default: throw new Error(`trace action "${action.do}" is not implemented yet`);
    }
  },
  choose: (node) => chooseOption({ out, line, cmd, terminal: sessionTerminal }, node.options),
  get caseFile() { return caseFile; },
  screenClass: (name, on) => screen.classList.toggle(name, on),
  glitchHello: (element) => glitchHello(element),
  reveal,
  runLevel,
  get ghost() { return ghost(); },
};

function buildContext() {
  return createGameContext({
    out,
    screen,
    line,
    type,
    say,
    cmd,
    wait,
    session,
    gfx,
    flash,
    staticBurst,
    corrupt,
    audio,
    caseFile,
    trace: { create: createTrace, current: () => activeTrace },
    terminal: sessionTerminal,
    gameOver,
    takeover: watcherTakeover,
    revealSourcePart: revealLevel01SourcePart,
    motionReduced,
    isSkipping,
  });
}

// The level is built once per session, from that session's context.
let levelSession = null;
let levelShell = null;
function level01() {
  if (levelSession !== session) {
    levelSession = session;
    levelShell = createLevel01(buildContext());
  }
  return levelShell;
}

// The ghost route's prompt and panel, also built once per session.
let ghostSession = null;
let ghostShell = null;
function ghost() {
  if (ghostSession !== session) {
    ghostSession = session;
    ghostShell = createGhost(buildContext());
  }
  return ghostShell;
}

// Runs the story in the current session (from the start, or from a label: the developer jumps). An abort (reboot,
// developer jump) is the only error swallowed here; anything else is a real bug and must surface.
async function startStory(options) {
  const owner = session;
  try {
    await engine.run(options);
  } catch (error) {
    swallowAbort(error);
  } finally {
    if (!owner.isAborted()) stopAmbient(); // victory / game-over exits leave no jittering logo behind
  }
}

const power = createPowerUi({ beginSession, startStory: () => startStory(), screen, out, line, wait, audio, caseFile, setRain });

prepareRun();
power.open();
startPerfMonitor({ allowOverride: isLocalDevelopment() });
power.initialize.addEventListener('click', () => { power.launchStory().catch(swallowAbort); });
power.restart.addEventListener('click', () => { power.resetGame().catch(swallowAbort); });
// The developer console (localhost / preview hosts only) gets what its scene jumps and previews need; its code is
// loaded on demand (js/dev/), so production never fetches it.
installDeveloperMenu({
  beginSession, startStory, runLevel, out, screen, line, wait, audio, caseFile, createTrace, closePrompt,
  reveal, logo, gfx, watcherTakeover, gameOver, isAbortError,
  // read-only accessors for the console's state inspector (phase 7.5)
  getEngine: () => engine, getTrace: () => activeTrace, getSession: () => session, getPace: () => pace,
});
