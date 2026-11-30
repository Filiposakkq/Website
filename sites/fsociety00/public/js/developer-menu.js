// The gate of the developer console: decides whether this hostname may have it and adds the DEV button. The console
// itself (js/dev/panel.js) is loaded with a dynamic import on first use, so other hosts never fetch it.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function isLocalDevelopment() {
  return LOCAL_HOSTS.has(location.hostname);
}

/** @param {object} deps  everything the scene jumps and previews need (see js/dev/routes.js) */
export function installDeveloperMenu(deps) {
  if (!isLocalDevelopment()) return;

  const trigger = document.createElement('button');
  trigger.className = 'developer-trigger';
  trigger.type = 'button';
  trigger.textContent = 'DEV';
  trigger.setAttribute('aria-label', 'Open the developer console (local and preview builds only; Shift+Alt+D)');
  let opening = false;
  const open = async () => {
    // (a just-closed console stays in the DOM until its `close` event: only an open one counts)
    if (opening || document.querySelector('dialog.developer-panel[open]')) return;
    opening = true;
    trigger.disabled = true;
    try {
      const { openDeveloperPanel } = await import('./dev/panel.js');
      trigger.disabled = false; // focus returns to it when the dialog closes
      opening = false;
      await openDeveloperPanel({ trigger, deps });
    } finally {
      opening = false;
      trigger.disabled = false;
    }
  };
  trigger.addEventListener('click', open);
  // A modal dialog (the case board, the game-over panel) makes the button inert; the shortcut still opens the
  // console on top of it.
  addEventListener('keydown', (event) => {
    if (event.shiftKey && event.altKey && event.code === 'KeyD') {
      event.preventDefault();
      void open();
    }
  });
  document.body.appendChild(trigger);
}
