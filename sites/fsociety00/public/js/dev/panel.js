// The developer console (localhost and preview hostnames only; developer-menu.js decides and loads this module with a
// dynamic import, so production never fetches it). A native <dialog> opened with showModal(): focus stays inside,
// the page behind is inert, Escape closes it, and focus returns to the DEV button.

const GROUPS = [
  ['JUMP TO', [
    ['boot', 'BIOS / INTRO', 'Run the full startup sequence from the beginning.'],
    ['puzzle', 'LEVEL 01 // PUZZLE', 'Start directly at the terminal puzzle.'],
    ['puzzle-watcher', 'LEVEL 01 // WATCHER ROUTE', 'Test the watcher branch and its isolation decision.'],
    ['ending', 'GHOST SEQUENCE', 'Jump to the unlock flow and run the ghost sequence.'],
    ['identity', 'MR. ROBOT REVEAL', 'Play the identity reveal and dialogue.'],
  ]],
  ['PLAY ANIMATION', [
    ['logo', 'FSOCIETY WORDMARK', 'Replay the logo reveal.'],
    ['ghosted', 'GHOSTED STAMP', 'Preview the erased-user transformation.'],
    ['glitches', 'GLITCH SUITE', 'Preview the screen distortion effects.'],
    ['takeover', 'WATCHER TAKEOVER', 'Play the watcher closing the guest session.'],
    ['shutdown', 'CRT SHUTDOWN', 'Play the shutdown and reboot controls.'],
  ]],
];

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

/**
 * Opens the console. Resolves when it closes (with the chosen action or null).
 * @param {{ trigger: HTMLElement, onAction: (action: string) => void }} options
 */
export function openDeveloperPanel({ trigger, onAction }) {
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
    dialog.addEventListener('close', () => {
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
    for (const [groupName, actions] of GROUPS) {
      const group = el('section', 'developer-group');
      const buttons = el('div', 'developer-actions');
      for (const [action, name, description] of actions) {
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
