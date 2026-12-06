// The bad endings: the shutdown sequence after a game over and the watcher's takeover. Text and timing are story
// data (story-data/endings.js); this module drives the overlays. Created once per page.

import { pad2, formatClock } from './util.js';
import { GAME_OVER, TAKEOVER } from './story-data/endings.js';
import { TRACED } from './story-data/traced.js';
import { TRACE } from './story-data/constants.js';
import { t } from './i18n.js';

/**
 * The game-over panel's stats from `caseFile.snapshot()` (pure: checked by tools/validate-story.mjs).
 * @returns {Array<[string, string]>} label, value
 */
export function aftermathStats(snap) {
  const states = Object.values(snap?.evidence ?? {});
  const route = { unknown: 'TRUSTED UNKNOWN', watcher: 'TRUSTED WATCHER' }[snap?.route] ?? 'UNDECIDED';
  return [
    ['ROUTE', t(route)],
    ['EVIDENCE READ', String(states.filter((s) => s === 'unlocked' || s === 'decrypted').length)],
    ['EVIDENCE LOST', String(states.filter((s) => s === 'compromised').length)],
    ['HINTS USED', String(snap?.hintsUsed ?? 0)],
    ['TIME SURVIVED', formatClock(snap?.elapsed ?? 0)],
  ].map(([label, value]) => [t(label), value]);
}

/**
 * @param {object} deps
 * @param {HTMLElement} deps.screen
 * @param {(text?: string, cls?: string) => HTMLElement} deps.line
 * @param {{ play: (cue: string) => void, setScene: (scene: string) => void }} deps.audio
 * @param {(ms: number) => Promise<void>} deps.wait
 * @param {{ setFailureOutcome: (reason: string) => void }} deps.caseFile
 * @param {() => void} deps.closePrompt
 * @param {() => void} deps.stopAmbient
 * @param {(opacity: number, immediate?: boolean) => void} deps.setRain
 * @param {(dialog: HTMLDialogElement) => void} deps.openModal
 * @param {(nodes: object[], options: { id: string, skippable?: string|false, extras?: object }) => Promise<void>} deps.runSequence
 * @param {() => { onAbort: (fn: () => void) => void }} deps.getSession
 * @param {(ms?: number) => Promise<void>} deps.cascade  fx.cascade (phase 5): leaves #screen black
 */
export function createEndings({ screen, line, audio, wait, caseFile, closePrompt, stopAmbient, setRain, openModal, runSequence, getSession, cascade }) {
  const byId = (id) => document.getElementById(id);
  const powerPanel = byId('powerPanel');
  const powerLabel = powerPanel.querySelector('.power-label');
  const powerTitle = byId('powerTitle');
  const powerStatus = byId('powerStatus');
  const powerStats = byId('powerStats');
  const restartControl = byId('restartControl');
  const sequence = byId('shutdownSequence');
  const kicker = byId('shutdownKicker');
  const title = byId('shutdownTitle');
  const phaseLabel = byId('shutdownPhase');
  const counter = byId('shutdownCounter');
  const meter = byId('shutdownMeter');
  const events = byId('shutdownEvents');

  /**
   * The run ends badly. 'TRACE COMPLETE' plays the TRACED sequence (story-data/traced.js); every other reason
   * (LOCKED OUT, SESSION COMPROMISED, the developer test) plays the shorter shutdown overlay.
   */
  async function gameOver(trace, reason) {
    caseFile.setFailureOutcome(reason);
    closePrompt();
    stopAmbient();
    if (reason === TRACED.reason) await traced(trace);
    else await shutdown(trace, reason);
  }

  /** The trace reached 00:00: the source is identified and a remote operator takes the terminal. */
  async function traced(trace) {
    trace.halt(false); // the HUD stays on 00:00 / TRACE COMPLETE
    audio.play('trace-expire');
    line();
    line(`*** ${t(TRACED.reason)} ***`, 'warn');
    const hardCut = async (ms) => {
      audio.stopAll(); // abrupt on purpose: the silence is part of the effect
      setRain(0, true);
      trace.halt(true); // the HUD and the vignette go with the picture
      screen.style.opacity = '0';
      document.body.classList.add('powering-down');
      await wait(ms);
    };
    // Players see this often: from the second full showing in this page it can be held-to-skip to the panel.
    const skippable = tracedSeen ? 'traced' : false;
    await runSequence(TRACED.nodes, { id: 'traced', skippable, extras: { lockInput, cascade, hardCut } });
    tracedSeen = true;
    audio.setScene('shutdown'); // the low traced bed under the panel
    showAftermath(TRACED.aftermath);
  }

  /**
   * The game-over panel for every ending (the power dialog): headline and status per reason, the run's stats,
   * then [ REBOOT SYSTEM ].
   */
  function showAftermath({ label, title, status }) {
    powerLabel.textContent = t(label);
    // The two lines are translated as one phrase (key 'LOCKED\nOUT'), so Czech can make the words agree.
    const [first, second] = t(title.join('\n')).split('\n');
    powerTitle.replaceChildren(first, document.createElement('br'), second);
    powerStatus.textContent = t(status);
    powerStats.replaceChildren(...aftermathStats(caseFile.snapshot()).flatMap(([name, value]) => {
      const dt = document.createElement('dt');
      dt.textContent = name;
      const dd = document.createElement('dd');
      dd.textContent = value;
      return [dt, dd];
    }));
    powerStats.hidden = false;
    openModal(powerPanel);
    restartControl.focus();
  }

  let tracedSeen = false; // per page (createEndings runs once), not per run: a reboot keeps it

  // While the remote host types, the player's keys do nothing (the prompt is closed). The first typing key prints
  // one quiet notice. No focus is moved or trapped; the listener ends with the beat or with the session.
  let unlockInput = null;
  function lockInput(on) {
    unlockInput?.abort();
    unlockInput = null;
    if (!on) return;
    const controller = new AbortController();
    unlockInput = controller;
    getSession().onAbort(() => controller.abort());
    addEventListener('keydown', (event) => {
      if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
      controller.abort();
      audio.play('cmd-fail');
      line(t(TRACED.inputLocked), 'dim');
    }, { signal: controller.signal });
  }

  /** The remote session ends; the local terminal then powers down. */
  async function shutdown(trace, reason) {
    const data = GAME_OVER.closed;
    audio.setScene('shutdown');
    audio.play(data.cue);
    trace.halt(true);
    document.body.classList.add('powering-down');
    setRain(0, true);
    line();
    line(`*** ${t(reason)} ***`, 'warn');
    line(t(data.statusLine), 'warn');

    kicker.textContent = t(data.kicker);
    title.replaceChildren(...data.title.map((word) => {
      const span = document.createElement('span');
      span.textContent = t(word);
      return span;
    }));
    events.replaceChildren();
    sequence.hidden = false;
    for (let index = 0; index < data.phases.length; index++) {
      audio.play(index === data.phases.length - 1 ? 'power-cut' : 'shutdown-stage');
      const [phase, event] = data.phases[index];
      sequence.dataset.phase = String(index + 1);
      phaseLabel.textContent = t(phase);
      counter.textContent = `${pad2(index + 1)} / ${pad2(data.phases.length)}`;
      meter.style.setProperty('--shutdown-progress', String((index + 1) / data.phases.length));
      const entry = document.createElement('div');
      entry.className = 'shutdown-event';
      entry.textContent = `> ${t(event)}`;
      events.appendChild(entry);
      await wait(data.stepMs);
    }

    sequence.hidden = true;
    const powerLine = line(t(GAME_OVER.powerDownLine), 'big powering-down-line');
    await wait(900);
    powerLine.classList.add('powering-down-line-active');
    screen.classList.add('shutdown');
    await wait(1350);
    showAftermath(GAME_OVER.panels[reason] ?? GAME_OVER.panels.default);
  }

  /** The watcher takes over the guest shell (the `abort` trap on his route). The player is left with a short clock. */
  async function watcherTakeover(trace) {
    audio.setScene('intrusion');
    audio.play('intrusion');
    const overlay = document.createElement('div');
    overlay.className = 'breach-sequence';
    overlay.setAttribute('role', 'alert');
    const frame = document.createElement('div');
    frame.className = 'breach-frame';
    const kickerLine = document.createElement('div');
    kickerLine.className = 'breach-kicker';
    kickerLine.textContent = t(TAKEOVER.kicker);
    const heading = document.createElement('div');
    heading.className = 'breach-title';
    heading.append(t(TAKEOVER.title[0]), document.createElement('br'), t(TAKEOVER.title[1]));
    const feed = document.createElement('div');
    feed.className = 'breach-feed';
    feed.setAttribute('aria-live', 'assertive');
    const track = document.createElement('div');
    track.className = 'breach-track';
    const progress = document.createElement('span');
    track.appendChild(progress);
    frame.append(kickerLine, heading, feed, track);
    overlay.appendChild(frame);
    document.body.appendChild(overlay);
    screen.classList.add('intrusion');
    trace.set(TRACE.takeover);
    trace.boost(TRACE.takeoverRate);

    const stages = TAKEOVER.stages;
    for (const [index, stage] of stages.entries()) {
      const entry = document.createElement('div');
      entry.textContent = `> ${t(stage)}`;
      feed.appendChild(entry);
      audio.play(index === stages.length - 1 ? 'disconnect' : 'signal');
      progress.style.transform = `scaleX(${(stages.length - index - 1) / stages.length})`;
      setRain(0.75);
      await wait(TAKEOVER.stageMs);
    }
    overlay.remove();
    screen.classList.remove('intrusion');
    audio.setScene('puzzle');
    setRain(0.22);
    TAKEOVER.afterLines.forEach((text) => line(t(text), 'warn'));
    await wait(300);
  }

  return { gameOver, watcherTakeover };
}
