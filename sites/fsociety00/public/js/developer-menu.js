// The gate of the developer console: decides whether this hostname may have it and adds the DEV button. The console
// itself (js/dev/panel.js and the rest of js/dev/) is loaded with a dynamic import on first use, so other hosts never
// fetch it. A hostname check is not access control: the console only jumps scenes (spoilers, no data).

/**
 * Where the console is allowed (owner decision, confirmed 2026-11-30): this machine and Cloudflare preview URLs
 * (`<alias>-<worker>.<account>.workers.dev`), never production. The production names are denied first, whatever
 * else matches. Open: if the production Worker's own `*.workers.dev` URL is enabled, it matches the preview pattern;
 * disable that URL in Cloudflare (or narrow `previewSuffix`).
 */
export const DEVELOPER_HOSTS = {
  deny: ['fsociety.filiposakkq.dev', 'filiposakkq.dev', 'www.filiposakkq.dev'],
  local: ['localhost', '127.0.0.1', '[::1]'],
  previewSuffix: '.workers.dev',
};

/** True where the developer console (and the `?perf=` override) may run. Pure: tested in tools/validate-story.mjs. */
export function isDeveloperHost(hostname) {
  const host = String(hostname ?? '').toLowerCase();
  if (DEVELOPER_HOSTS.deny.includes(host)) return false;
  return DEVELOPER_HOSTS.local.includes(host) || (host.endsWith(DEVELOPER_HOSTS.previewSuffix) && host.length > DEVELOPER_HOSTS.previewSuffix.length);
}

/** The current page's host (kept under its old name: story.js and perf.js call it). */
export function isLocalDevelopment() {
  return isDeveloperHost(location.hostname);
}

/** @param {object} deps  everything the scene jumps and previews need (see js/dev/routes.js) */
export function installDeveloperMenu(deps) {
  if (!isLocalDevelopment()) return;

  const trigger = document.createElement('button');
  trigger.className = 'developer-trigger';
  trigger.type = 'button';
  trigger.textContent = 'DEV';
  trigger.setAttribute('aria-label', 'DEV: open the developer console (local and preview builds only; Shift+Alt+D)');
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
