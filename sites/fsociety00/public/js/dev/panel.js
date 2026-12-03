// The developer console (localhost and preview hostnames only; developer-menu.js decides and loads this module with a
// dynamic import, so production never fetches it). A native <dialog> opened with showModal(): focus stays inside,
// the page behind is inert, Escape closes it, and focus returns to the DEV button.

import { SCENES, SCREEN_PREVIEWS, createDeveloperRoutes } from './routes.js';
import { ANIMATIONS } from './animations.js';
import { buildSoundSection } from './sounds.js';
import { buildInspector } from './inspector.js';

const GROUPS = [['JUMP TO', SCENES], ['PLAY ANIMATION', SCREEN_PREVIEWS]];

let runRoute = null; // one route runner per page, built on first use from story.js's dependencies

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const SAMPLE = [
  ['dim', 'guest@fsociety00:~$ cat /var/log/relay.log'],
  ['', '[ok] relay 198.51.100.12 latency 41ms'],
  ['warn', '[ALERT] watcher: connection hostile'],
  ['', '<unknown> type help.'],
];

// The preview stage: the game's effect classes on a sample screen inside the console (js/dev/animations.js).
function buildStage() {
  const section = el('section', 'developer-group');
  const stage = el('div', 'developer-stage');
  stage.setAttribute('aria-hidden', 'true'); // decorative sample text; the status line says what plays
  const screen = el('div', 'screen developer-stage-screen');
  const sample = el('div', 'output');
  for (const [cls, text] of SAMPLE) sample.appendChild(el('div', cls, text));
  screen.appendChild(sample);
  const fx = el('div', 'fx-layer');
  const noise = el('div', 'noise-layer');
  noise.style.backgroundImage = document.getElementById('noise')?.style.backgroundImage ?? '';
  stage.append(screen, fx, noise);
  const status = el('p', 'developer-stage-status', 'Pick an effect. It plays here, not on the game.');
  status.setAttribute('aria-live', 'polite');

  let controller = null;
  let last = null;
  const stop = () => controller?.abort();
  async function play(animation) {
    stop();
    last = animation;
    const own = new AbortController();
    controller = own;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('quiet-motion');
    if (reduced) {
      status.textContent = `${animation.label}: off with reduced motion (the game shows the same information without it)`;
      return;
    }
    status.textContent = `${animation.label}: playing`;
    const sleep = (ms) => new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, ms);
      own.signal.addEventListener('abort', () => { clearTimeout(timer); reject(own.signal.reason); }, { once: true });
    });
    try {
      await animation.play({ screen, fx, noise, sample }, sleep);
      status.textContent = `${animation.label}: done`;
    } catch (error) {
      if (!own.signal.aborted) throw error;
      status.textContent = `${animation.label}: stopped`;
    } finally {
      if (controller === own) controller = null;
    }
  }

  const chips = el('div', 'developer-chips');
  for (const animation of ANIMATIONS) {
    const chip = el('button', 'developer-chip', animation.label);
    chip.type = 'button';
    chip.dataset.animation = animation.id;
    chip.addEventListener('click', () => { void play(animation); });
    chips.appendChild(chip);
  }
  const controls = el('div', 'developer-chips');
  const replay = el('button', 'developer-chip', 'REPLAY');
  replay.type = 'button';
  replay.addEventListener('click', () => { if (last) void play(last); });
  const stopButton = el('button', 'developer-chip', 'STOP');
  stopButton.type = 'button';
  stopButton.addEventListener('click', stop);
  const toggle = el('label', 'developer-toggle');
  const box = el('input');
  box.type = 'checkbox';
  box.checked = document.body.classList.contains('quiet-motion');
  box.addEventListener('change', () => document.body.classList.toggle('quiet-motion', box.checked));
  toggle.append(box, el('span', '', 'REDUCED MOTION (whole game)'));
  controls.append(replay, stopButton, toggle);

  section.append(el('h3', 'developer-group-title', 'PREVIEW STAGE'), stage, status, chips, controls);
  return { section, stop };
}

/**
 * Opens the console. Resolves when it closes (with the chosen action or null).
 * @param {{ trigger: HTMLElement, deps: object }} options  deps: what story.js hands to installDeveloperMenu
 */
export function openDeveloperPanel({ trigger, deps }) {
  runRoute ??= createDeveloperRoutes(deps);
  const onAction = (id) => {
    void deps.audio.unlock()
      .then(() => runRoute(id))
      .catch((error) => {
        if (deps.isAbortError(error)) return; // a newer route or a reboot replaced this one
        console.error(`Developer route "${id}" failed.`, error);
      });
  };
  const dialog = el('dialog', 'developer-panel');
  dialog.setAttribute('aria-labelledby', 'developer-title');

  const header = el('div', 'developer-header');
  const title = el('h2', '', 'DEVELOPER CONSOLE');
  title.id = 'developer-title';
  header.append(el('div', 'developer-kicker', 'LOCAL / PREVIEW BUILD // TEST CONTROLS'), title);

  return new Promise((resolve) => {
    let result = null;
    const close = (action = null) => {
      result = action;
      dialog.close();
    };
    const stage = buildStage();
    const inspector = buildInspector(deps, (id) => { close(id); onAction(id); }, el);
    dialog.addEventListener('close', () => {
      stage.stop();
      inspector.stop();
      dialog.remove();
      trigger.focus();
      resolve(result);
    }, { once: true });
    // A click on the backdrop lands on the <dialog> element itself, outside its box.
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (!inside) close();
    });

    const list = el('div', 'developer-groups');
    list.appendChild(inspector.section);
    for (const [groupName, actions] of GROUPS) {
      const group = el('section', 'developer-group');
      const buttons = el('div', 'developer-actions');
      for (const { id: action, label: name, description } of actions) {
        const button = el('button', 'developer-action');
        button.type = 'button';
        button.dataset.action = action;
        button.append(el('span', 'developer-action-name', name), el('span', 'developer-action-description', description));
        button.addEventListener('click', () => {
          close(action);
          onAction(action);
        });
        buttons.appendChild(button);
      }
      group.append(el('h3', 'developer-group-title', groupName), buttons);
      list.appendChild(group);
    }
    list.appendChild(stage.section);
    list.appendChild(buildSoundSection(deps.audio, el).section);

    const footer = el('div', 'developer-footer');
    const closeButton = el('button', 'developer-close', '[ CLOSE ]');
    closeButton.type = 'button';
    closeButton.addEventListener('click', () => close());
    footer.append(el('span', '', 'LOCAL / PREVIEW ONLY // NEVER ON PRODUCTION'), closeButton);
    dialog.append(header, list, footer);
    document.body.appendChild(dialog);
    dialog.showModal();
    dialog.querySelector('.developer-action')?.focus();
  });
}
