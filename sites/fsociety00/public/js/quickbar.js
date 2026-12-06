// The quick-action bar (phase 9.1, extra 4): tappable command chips for phones, shown while the Level 01 shell waits
// for a command. The chips come from the command registry (`registry.chips(env)`), so they follow the route and the
// game state. A chip runs its command through the normal terminal path (same sounds, same echo); a chip with
// arguments opens a second row (files, evidence ids); `unlock` only fills the prompt: the key must be typed.
// Created by tty.js, which shows it with a pending readCommand and hides it when that settles.

import { t } from './i18n.js';

/**
 * @param {{ run: (text: string) => void, fill: (text: string) => void, step: (direction: number) => void,
 *   enter: () => void, onKeyboard: () => void }} actions  step/enter: the history chips; onKeyboard: the keyboard
 *   height changed (the terminal scrolls its newest line back into view)
 * @returns {{ show: (chips: object[]) => void, hide: () => void }}
 */
export function createQuickBar({ run, fill, step, enter, onKeyboard }) {
  const bar = document.createElement('div');
  bar.id = 'quickbar';
  bar.className = 'quickbar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', t('Quick commands'));
  bar.hidden = true;
  document.body.appendChild(bar);

  let chips = [];

  function chip(label, onPick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quickbar-chip';
    button.textContent = label;
    button.tabIndex = -1;
    // Keep the focus where it is: a tap must not close (or open) the on-screen keyboard.
    button.addEventListener('pointerdown', (event) => event.preventDefault());
    button.addEventListener('click', onPick);
    return button;
  }

  function render(buttons) {
    bar.replaceChildren(...buttons);
    buttons.forEach((button, index) => { button.tabIndex = index === 0 ? 0 : -1; });
  }

  // History first (phones have no arrow keys): ↑ ↓ recall a command into the prompt, ⏎ runs what is there.
  function historyChips() {
    return [['↑', t('Previous command'), () => step(-1)], ['↓', t('Next command'), () => step(1)], ['⏎', t('Run the prompt'), enter]]
      .map(([label, name, onPick]) => {
        const button = chip(label, onPick);
        button.setAttribute('aria-label', name);
        button.classList.add('quickbar-chip--key');
        return button;
      });
  }

  function top() {
    render([...historyChips(), ...chips.map((entry) => chip(entry.args ? `${entry.label} ▸` : entry.label, () => {
      if (entry.fill) fill(`${entry.text} `);
      else if (entry.args) args(entry);
      else run(entry.text);
    }))]);
  }

  // The on-screen keyboard (phase 9.2): the visual viewport shrinks while the layout viewport may not (iOS, Chrome on
  // Android by default), so a `bottom: 0` bar would sit behind the keyboard. Lift it by the covered height and give
  // the screen the same extra room (--keyboard). Only a real height change re-scrolls, so it never fights the
  // player's own scrolling.
  const viewport = window.visualViewport;
  let covered = 0;
  function place() {
    const now = viewport ? Math.max(0, Math.round(innerHeight - viewport.height - viewport.offsetTop)) : 0;
    if (now === covered) return;
    covered = now;
    bar.style.transform = covered ? `translateY(-${covered}px)` : '';
    document.body.style.setProperty('--keyboard', `${covered}px`);
    onKeyboard();
  }
  viewport?.addEventListener('resize', place);
  viewport?.addEventListener('scroll', place);

  function args(entry) {
    const values = entry.args();
    if (!values.length) { run(entry.text); return; } // nothing to pick: the command explains its usage
    render([chip(t('◂ back'), top), ...values.map((value) => chip(value, () => run(`${entry.text} ${value}`)))]);
  }

  // Arrow keys move along the toolbar (one tab stop), Home/End jump to the ends.
  bar.addEventListener('keydown', (event) => {
    const buttons = [...bar.querySelectorAll('.quickbar-chip')];
    const at = buttons.indexOf(document.activeElement);
    if (at < 0) return;
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: buttons.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = buttons[(next + buttons.length) % buttons.length];
    buttons.forEach((button) => { button.tabIndex = button === target ? 0 : -1; });
    target.focus();
  });

  return {
    show(list) {
      chips = list;
      if (!chips.length) { this.hide(); return; }
      top();
      bar.hidden = false;
      document.body.classList.add('quickbar-visible');
    },
    hide() {
      bar.hidden = true;
      bar.replaceChildren();
      document.body.classList.remove('quickbar-visible');
    },
  };
}
