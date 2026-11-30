// The gate of the developer console: decides whether this hostname may have it and adds the DEV button. The console
// itself (js/dev/panel.js) is loaded with a dynamic import on the first click, so other hosts never fetch it.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function isLocalDevelopment() {
  return LOCAL_HOSTS.has(location.hostname);
}

export function installDeveloperMenu(onAction) {
  if (!isLocalDevelopment()) return;

  const trigger = document.createElement('button');
  trigger.className = 'developer-trigger';
  trigger.type = 'button';
  trigger.textContent = 'DEV';
  trigger.setAttribute('aria-label', 'Open the developer console (local and preview builds only)');
  trigger.addEventListener('click', async () => {
    trigger.disabled = true;
    try {
      const { openDeveloperPanel } = await import('./dev/panel.js');
      trigger.disabled = false; // focus returns to it when the dialog closes
      await openDeveloperPanel({ trigger, onAction });
    } finally {
      trigger.disabled = false;
    }
  });
  document.body.appendChild(trigger);
}
