// The developer console (localhost and preview hostnames only; developer-menu.js decides and loads this module with a
// dynamic import, so production never fetches it). A native <dialog> opened with showModal(): focus stays inside,
// the page behind is inert, Escape closes it, and focus returns to the DEV button.

import { SCENES, SCREEN_PREVIEWS, createDeveloperRoutes } from './routes.js';

const GROUPS = [['JUMP TO', SCENES], ['PLAY ANIMATION', SCREEN_PREVIEWS]];

let runRoute = null; // one route runner per page, built on first use from story.js's dependencies

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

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
