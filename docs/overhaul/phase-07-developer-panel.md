# Phase 7 — Developer panel fix & upgrade

Read [`README.md`](README.md) first.

- **Branch:** `overhaul/phase-7-devpanel`
- **Depends on:** phase 1 merged (session/abort, native dialogs). **Best done after phases 2–6** so it can preview the final sounds, animations, scenes and state; if done earlier, build it against registries (`audio.list()`, the story engine's labels, the effect names) so it keeps working as those grow
- **Review items covered:** 15 (dev panel focus trapping), 17 (`.developer-*` font sizes)
- **Plan section:** 7 (Developer panel fix)
- **Touches:** `js/developer-menu.js`, `js/story.js` (`runDeveloperRoute`, `installDeveloperMenu` wiring at the bottom), `styles.css` (`.developer-*`), `tools/check-fonts.sh` (remove the last exclusion)

## Goal

A reliable test console (localhost and Cloudflare preview URLs only): jump to any scene with the new cancel-and-restart flow, preview any animation or sound in isolation, and inspect live game state. It must still be impossible to use in production.

## Current state (baseline `8ea680b`)

- `developer-menu.js` exports `isLocalDevelopment()` (hostnames `localhost`, `127.0.0.1`, `[::1]`) and `installDeveloperMenu(onAction)`, which adds a `DEV` button and builds an overlay `div` containing a `section role="dialog" aria-modal="true"` made of JS-created DOM. It only handles `Escape` and overlay clicks; **no focus trap** (Tab leaves the panel into hidden content), and the page behind stays interactive.
- Actions (data: `groups` in `openDeveloperMenu`):
  - JUMP TO: `boot` (BIOS / intro), `puzzle` (Level 01 puzzle), `puzzle-watcher` (watcher route), `ending` (ghost sequence), `identity` (Mr. Robot reveal)
  - PLAY ANIMATION: `logo`, `ghosted`, `glitches`, `takeover`, `shutdown`
- `story.js` `runDeveloperRoute(route)` handles each route (also sets `trusted`, scene audio, clears ambient intervals) and, in the baseline, restarts with `void boot()` without cancelling the previous run. Phase 1 fixed that with the session model; verify the dev route now calls `session.abort()` first.
- Wiring: `installDeveloperMenu(async (action) => runDeveloperRoute(action))` near the end of `story.js`.
- `.developer-*` CSS has sub-10px fonts.

## Tasks

### 7.1 Focus and structure

- [x] Convert the panel to a native `<dialog>` + `showModal()` (focus trap, inert background, `Escape` handled natively). Remove the manual overlay and `document` keydown listener. Return focus to the `DEV` trigger on close. Preserve "click outside closes" (listen for a click whose target is the dialog element itself).
- [x] The phase 1 terminal focus rule must not steal focus while the dialog is open (it checks `dialog[open]`; verify).
- [x] Fonts ≥ 11px in all `.developer-*` CSS; remove the exclusion in `tools/check-fonts.sh` so it lints the whole stylesheet.

### 7.2 Scene jumps that really work

- [x] Every jump button does: `session.abort()` → full DOM/state reset (the same path as the reboot) → start the target scene with the right preconditions (trust route, trace time, evidence state). Define scene entry points in one table (`SCENES = { boot, intro, trust-choice, puzzle, puzzle-watcher, ghost, identity, traced, … }`) next to the story data so adding a scene is one line. Phase 3's engine labels are the natural entry points (`engine.start({ label })`).
- [x] Add jumps for the phase 4–6 scenes that exist by then: `trust-choice`, `evidence board open`, `traced` (the TRACED sequence), game over variants.
- [x] Stress test: clicking jump buttons rapidly 20 times leaves exactly one live story (assert `session.pending()` is small and stable, no duplicated output, no console errors).

### 7.3 Animation preview in an isolated container

- [x] A "PLAY ANIMATION" button must not disturb the running game. Provide a **preview stage** inside the panel (a framed box with its own dark background) where each animation plays on sample content: the five glitches (`rgb`, `slice`, `roll`, `invert`, `zoom`), flash, screen tear, ghost interference, the logo reveal, the TRACED cascade, trace HUD states (`calm/warn/critical/expired`), shutdown. Where an effect is inherently full-screen (shutdown, takeover), keep the existing full-screen preview but go through the session so it can be cancelled.
- [x] Each preview has Replay and Stop buttons, and a "reduced motion" toggle to see the fallback.
- [x] Effects register in one table (`ANIMATIONS = { id, label, description, play(stage, session) }`) shared with phase 5's effect module, so new effects show up automatically.

### 7.4 Sound preview

- [x] A list of every cue from `audio.list()` (phase 2 registry: name, category, description), grouped by category, with a play button each, a volume slider (dev only, does not change the shipped master), and scene/bed buttons for `setScene(...)` with a visible "now playing bed". Audio needs the context unlocked: the panel's first sound button calls `audio.unlock()` if needed (user gesture is satisfied by the click).
- [x] Never log errors for unknown cues; the list comes from the registry.

### 7.5 State inspector

- [x] A live, read-only view (updates ~4×/s while the panel is open, not when closed) showing: current story stage/label (from the engine), trace time left and speed multiplier, trust route, evidence list with states (phase 4) or discoveries (before phase 4), hints used, failed unlock attempts, current audio scene, skip flags, active session id and pending timers, `quiet-motion`/reduced-motion status, `perf-lite` (phase 5).
- [x] Read through an explicit debug accessor exported by modules (e.g. `engine.getState()`, `trace.left()`, `caseFile.snapshot()`), **not** by adding `window.*` globals.
- [x] A few safe state setters useful for testing: set trace time, grant all evidence, force trust route. Clearly labeled as dev-only; they must call the same public methods the game uses.

### 7.6 Production safety

- [x] The panel and everything it imports for previews must be inert unless `isLocalDevelopment()`; ideally the heavy preview code is loaded with a dynamic `import()` only on localhost so it is never fetched in production. Add a smoke test that loads the page on a non-local hostname (Playwright `route` rewriting the host, or run the server bound to `127.0.0.2`/a custom `Host` header and test `isLocalDevelopment()` returns false there) and asserts no `DEV` button and no developer modules in the network log.
- [x] Keep a label such as "LOCAL / PREVIEW ONLY".

### Developer panel hostnames (decided 2026-10-13)

The panel is available on `localhost`, `127.0.0.1`, `[::1]` **and on Cloudflare preview hostnames**, and never on production.

- [x] Replace the single `isLocalDevelopment()` check with one function (e.g. `isDeveloperHost(hostname)`) that returns true for the local names and for the preview pattern, and false for everything else. Keep the production names `fsociety.filiposakkq.dev` and `filiposakkq.dev` as an explicit deny list that wins over any pattern. Keep the patterns in one constant at the top of the file.
- [ ] Preview pattern: assumed to be `*.workers.dev` (Cloudflare preview URLs look like `<alias>-<worker>.<account>.workers.dev`). **Unverified: the owner confirms the exact hostname on a real preview and whether the production Workers' own `workers.dev` URLs are enabled** (if they are, the panel would show there too; the owner then disables them or the pattern must be narrower).
- [x] The 7.6 smoke test asserts: no `DEV` button and no developer module fetched on the production hostnames and on an unrelated hostname; the button is present on `localhost` and on a hostname matching the preview pattern.
- [x] Update the "Do not break" line (`CLAUDE.md`), `owner-test-checklist.md` (DEV button check) and `docs/state/ui-and-css.md` in the same PR.
- A hostname check is not access control. The panel only jumps scenes (spoilers, no data). If real protection is wanted, put Cloudflare Access on the production Worker; not planned.

## Out of scope

Changing gameplay, adding new cues/animations (they belong to their phases; the panel just lists them).

## Verification

- [x] Keyboard: open with the DEV button via Enter, Tab cycles only inside the panel, Escape closes, focus returns to the DEV button.
- [x] Every jump works from every other state (matrix test: from each scene jump to each scene), no leftover timers.
- [ ] Every animation preview plays and stops; every cue plays (owner listens).
- [x] Inspector values match reality (compare with the game's own HUD).
- [x] Production-hostname test passes (no dev code loaded).
- [x] `tools/check-fonts.sh` passes on the whole stylesheet; 390×844 screenshot of the panel is usable on a phone.

## Done when

The panel is a real modal dialog, scene jumps use the cancel-and-restart flow reliably, animation and sound previews work from the registries, the state inspector is live, and nothing ships to production.

## Carried over from the phase 1 review

- [x] The DEV `boot` route calls `runStory()` directly, so the ambient-interval cleanup in `startStory`'s `finally` does not run when it ends normally. Route it through `startStory` / the new scene table.


## Checkpoint log

Commit and push after **every row** (see "Checkpoints" in the master README). Update the row (status `todo` / `in progress` / `done` / `wip` / `skipped`, short commit hash, one line of notes) in the same push. Add rows if you split a step. A Claude resuming this phase continues at the first row that is not `done`.

| Step | Status | Commit | Notes |
|---|---|---|---|
| 7.1 Native dialog + focus + fonts | done | 373232f | `js/dev/panel.js` (dynamic import) as a native `<dialog>` + `showModal()`; `::backdrop` instead of the blurred overlay; fonts ≥ 11px, `check-fonts.sh` checks the whole file; keyboard smoke scenario |
| 7.2 Scene jumps via cancel-and-restart | done | 9f556df | `SCENES` + `SCREEN_PREVIEWS` tables in `js/dev/routes.js` (16 entries, loaded with the panel); every route through `beginSession` + `startStory`; Shift+Alt+D over modals; stress smoke |
| 7.3 Animation preview stage | done | c21f160 | `js/dev/animations.js` `ANIMATIONS` (glitches from `FX_NAMES`/`FX_MS`, flash, static, jitter, warm-up, tear, voice interference, cascade) on a stage in the console; Replay/Stop/reduced toggle; smoke |
| 7.4 Sound preview | done | c72ca87 | `js/dev/sounds.js`: every `audio.list()` cue/alias by category, scene buttons with NOW PLAYING (`audio.scene()`), preview gain via `play(…, { gain })`; smoke |
| 7.5 State inspector | done | 0cdde45 | `js/dev/inspector.js`: live state 4x/s while open (engine pointer, trace time/mode/speed, case route, evidence, hints, failed keys, audio scene, skip, session handles, motion, perf-lite); SET TRACE / GRANT EVIDENCE / ROUTE setters; smoke |
| 7.6 Production safety test | done | (this push) | `isDeveloperHost()` (local + `*.workers.dev`, production denied first) in one constant; validate-story host table; smoke serves the game as production / unrelated / preview hosts; docs + CLAUDE.md |

## Implementation notes

_(Keep a **Resume point** block first. It is advisory and goes stale, so write it at the **start of every session** after re-deriving the state from the code, and again if you stop early: branch + head commit, `last green commit`, step in progress, anything broken or half-edited, failing tests, next command. Mark the previous block `(historical)`. Then append here)_

### Resume point (2026-11-30, phase 7 finished)

- Branch `overhaul/phase-7-devpanel`, stacked on `overhaul/phase-6-traced` (PR #17, on PR #16): every row 7.1 to 7.6 is done and pushed, and the PR is open with base `overhaul/phase-6-traced`. After #16 and #17 are merged, merge `main` into this branch and switch the base to `main` (no rebase). Nothing merged; **the owner has not tested phases 5 to 7**. Last green: the 7.6 commit (full smoke, `validate-story`, `check-fonts`, `check-animations`). Nothing half edited.
- Open for the owner: confirm the real preview hostname matches `*.workers.dev`, and that the production Worker's own `workers.dev` URL is disabled (otherwise the console would show there).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### Resume point (2026-11-30, after 7.5) (historical)

- Branch `overhaul/phase-7-devpanel`, stacked on `overhaul/phase-6-traced` (PR #17, on PR #16; nothing merged; the owner has not tested phases 5 to 7). 7.1 to 7.5 done and pushed. Next: **7.6** (`isDeveloperHost(hostname)`: local names + `*.workers.dev`, production names denied first; smoke on fake hostnames via Playwright routes; CLAUDE.md, owner checklist, state docs), then the PR. Last green: the 7.5 commit (full smoke).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### Resume point (2026-11-30, after 7.4) (historical)

- Branch `overhaul/phase-7-devpanel`, stacked on `overhaul/phase-6-traced` (PR #17, on PR #16; nothing merged; the owner has not tested phases 5 to 7). 7.1 to 7.4 done and pushed. Next: **7.5** (live state inspector, ~4x/s while open, plus safe setters: trace time, all evidence, trust route). Last green: the 7.4 commit (full smoke).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### Resume point (2026-11-30, after 7.3) (historical)

- Branch `overhaul/phase-7-devpanel`, stacked on `overhaul/phase-6-traced` (PR #17, on PR #16; nothing merged; the owner has not tested phases 5 to 7). 7.1 to 7.3 done and pushed. Next: **7.4** (sound preview from `audio.list()`, scenes/beds with now-playing). Last green: the 7.3 commit (full smoke).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### Resume point (2026-11-30, after 7.2) (historical)

- Branch `overhaul/phase-7-devpanel`, stacked on `overhaul/phase-6-traced` (PR #17, on PR #16; nothing merged; the owner has not tested phases 5 to 7). 7.1 and 7.2 done and pushed. Next: **7.3** (animation preview stage in the panel: `ANIMATIONS` table, Replay/Stop, reduced-motion toggle). Last green: the 7.2 commit (full smoke).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### Resume point (2026-11-30, after 7.1) (historical)

- Branch `overhaul/phase-7-devpanel`, **stacked on `overhaul/phase-6-traced`** (PR #17, itself on phase 5's PR #16; nothing merged; the owner has not tested phases 5 to 7). 7.1 done and pushed. Next: **7.2** (scene table + cancel-and-restart jumps, `boot` via `startStory`, jumps for trust-choice / board / traced / game-over variants, 20-click stress test). Last green: the 7.1 commit (full smoke).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### 7.1 native dialog, focus, fonts (done)

Re-verified first: the panel was a JS-built `div.developer-overlay` with a `section role=dialog aria-modal=true`, closed by a document `keydown` and an overlay click; no focus trap. Phase 1 already moved the scene jumps to `beginSession()` (abort + fresh session) in `js/dev-routes.js`. `tty.js` `modalOpen()` checks `dialog[open]`, so the terminal never steals focus from an open dialog.

- **`developer-menu.js` is now only the gate:** `isLocalDevelopment()` and the DEV button. The console moved to **`js/dev/panel.js`**, loaded with a dynamic `import()` on the first click (groundwork for 7.6: other hosts never fetch it).
- **`openDeveloperPanel({ trigger, onAction })`** builds a native `<dialog class="developer-panel">` and calls `showModal()`: focus stays in the dialog (or goes to the browser UI, never to the inert page), Escape closes it natively, a click on the backdrop (outside the dialog box) closes it, focus returns to DEV on close. The `data-action` names are unchanged (the smoke helper `devRoute` and phase 7.2 rely on them). Footer: `LOCAL / PREVIEW ONLY // NEVER ON PRODUCTION`.
- **CSS:** `.developer-overlay` (with the page's last `backdrop-filter: blur`) is gone; `.developer-panel::backdrop` is a plain dark fill; the panel sets its own size, margin and colour (UA dialog styles). The five sub-11px `.developer-*` fonts are now 11px. `tools/check-fonts.sh` no longer skips `.developer-*` (`--all` is kept as a no-op). The dead `body.perf-lite .developer-overlay` rule and `developer-backdrop-in` keyframes are removed.
- New smoke scenario `desktop: developer console is a keyboard-safe modal dialog` (Enter opens, 25 Tabs never reach the page behind, Escape closes, focus back on DEV).

### 7.2 scene jumps (done)

- `js/dev-routes.js` moved to **`js/dev/routes.js`** and is imported only by `js/dev/panel.js` (so it is fetched only after DEV is used). `story.js` no longer imports it: it hands one deps object to `installDeveloperMenu(deps)`, and the panel builds the route runner once.
- **One table per group:** `SCENES` (JUMP TO: `boot`, `intro`, `trust-choice`, `puzzle`, `puzzle-watcher`, `board`, `ending`, `identity`, `traced`, `locked-out`, `compromised`) and `SCREEN_PREVIEWS` (PLAY ANIMATION: `logo`, `ghosted`, `glitches`, `takeover`, `shutdown`), each entry `{ id, label, description, trusted?, beforeChoice?, board?, run(ctx) }`. Adding a scene is one entry; the panel builds its buttons from the tables. The table lives in `js/dev/` (not next to the story data as the plan suggested) because the runners need DOM-side helpers; the engine labels they start from are the story's (`boot`, `intro`, `trust`, `unlock`, `reveal`).
- **Every route:** `beginSession()` (abort + fresh session) → the same reset as a reboot (prompt, dialogs, output, HUD + vignette, overlays, screen classes) → case file started (`beforeChoice` scenes leave the trust choice to the story; `board: false` keeps the CASE FILE button hidden for `boot` and `intro`) → the scene. Engine scenes go through **`startStory({ from, state })`** (`startStory` now takes the engine's run options), so the ambient-interval cleanup in its `finally` runs for them too (fixes the phase 1 carry-over about the `boot` route).
- New scenes: `intro`, `trust-choice` (a pending trace like the real intro), `board` (the puzzle with the board open), `traced` (a 3-second trace: the full TRACED sequence), `locked-out` and `compromised` (the game-over variants).
- **Shift+Alt+D** opens the console too: a modal dialog (the board, the game-over panel) makes the DEV button inert, and a `showModal()` dialog can open on top of it. Found by the stress test: a just-closed console stays in the DOM until its `close` event, so the gate now only refuses when an *open* console exists.
- New smoke scenario `desktop: every developer jump works and 20 rapid jumps leave one live story`: checks all 16 entries exist, plays each one (1.5 s, any console error fails), then 20 rapid jumps in a scrambled order and a final `puzzle`: one `#output`, one HUD, one test-route banner, no console left open, live session handles small and not growing. This replaces the plan's full 16 x 16 matrix (too slow for every run); the sequence and the scrambled order cover many from/to pairs.

### 7.3 animation preview stage (done)

- **`js/dev/animations.js` `ANIMATIONS`** (`{ id, label, play(stage, sleep) }`): the five glitches are generated from `fx-screen.js` `FX_NAMES` and the newly exported `FX_MS` (a new glitch name appears by itself), plus FLASH, STATIC BURST, GLITCH (TEXT JITTER), CRT WARM-UP, SCREEN TEAR, VOICE INTERFERENCE and TRACED CASCADE. Each one puts the game's own CSS classes on the stage's own elements, so the preview looks exactly like the effect.
- **The stage** (PREVIEW STAGE in the console): a 150 px box with a sample `.screen` / `.output`, its own `.fx-layer` and `.noise-layer` (the noise copies the game's pre-rendered tile). To make that possible the effect CSS selectors went from ids to classes: `#fx` → `.fx-layer`, `#noise` → `.noise-layer` (the game's elements keep their ids and gain the classes). REPLAY, STOP (an AbortController: every effect removes its classes in `finally`), and a **REDUCED MOTION (whole game)** checkbox that toggles the real `body.quiet-motion`; with it on, a preview reports that the effect is off (the game shows the same information without it). Closing the console stops a running preview.
- **Not on the stage, on purpose:** the logo reveal, the ghosted stamp, the watcher takeover and the CRT shutdown stay full-screen previews (PLAY ANIMATION), as the plan allows for inherently full-screen effects; they go through a fresh session like every jump, so a reboot or another jump cancels them. The **trace HUD states** are not on the stage either (their CSS is tied to the single `#hud`, which tests count): the state inspector in 7.5 can set the trace time, which shows every HUD state on the real HUD.
- New smoke scenario `desktop: developer preview stage plays every effect without touching the game` (every effect, no preview class ever lands on the game's `#screen`/`#fx`/`#noise`, STOP leaves nothing behind, the reduced toggle). Checked visually at 1280 and 390 px.

### 7.4 sound preview (done)

- **`js/dev/sounds.js` `buildSoundSection(audio, el)`**, the SOUND section of the console: one collapsible list per category with a button per cue and alias from `audio.list()` (the description is the tooltip); a button per audio scene from `audio/patches.js` `SCENES`; **NOW PLAYING** shows `audio.scene()`, a new read-only accessor on the audio controller. The first sound button calls `audio.unlock()` (the click is the gesture). Reactive cues (the trace tick) are previewed at 30 s left.
- **Volume:** the game has no master volume (phase 2 decision) and this does not add one. The slider is a PREVIEW GAIN passed as `play(name, { gain })`, which only affects the console's buttons.
- Built from the registries only, so new cues appear by themselves and no unknown name is ever played (an unknown cue would `console.warn`, which fails the smoke).
- New smoke scenario `desktop: developer sound preview plays every cue and scene from the registry` (one button per registry entry, all clicked, every scene, NOW PLAYING follows). **Nobody has listened** to them through the console; the owner's listening checklist still applies.

### 7.5 state inspector (done)

- **`js/dev/inspector.js` `buildInspector(deps, jump, el)`**, the LIVE STATE section at the top of the console: STORY (engine segment, label and pointer), TRUSTED, TRACE (time, mode, speed multiplier, running), CASE ROUTE, EVIDENCE (every record and its state), HINTS, FAILED KEYS, AUDIO SCENE, SKIPPING, SESSION HANDLES (`session.pending()`), MOTION (system reduced motion, `quiet-motion`), QUALITY (`perf-lite`). Refreshed every 250 ms while the console is open; the timer is cleared when it closes.
- Read through explicit accessors only (no `window.*`): `story.js` now also hands the console `getEngine`, `getTrace`, `getSession`, `getPace`; new read-only accessors `trace.speed()` and (7.4) `audio.scene()`; the rest already existed (`engine.getState()`, `trace.left()/mode()/isRunning()`, `caseFile.snapshot()`, `session.pending()`, `pace.isSkipping()`).
- **Setters (dev only, the game's own public methods):** SET TRACE (`trace.set(secs)`; this is also how to see every HUD state live: calm, warn ≤ 120, critical < 60, expired at 0), GRANT EVIDENCE (`caseFile.discover()` on every record, which only accepts what that route can find directly, then `caseFile.scan()` for every tier; encrypted records stay locked until decrypted, as in play), ROUTE: UNKNOWN / ROUTE: WATCHER (the `puzzle` / `puzzle-watcher` jumps, the only safe way to change the trust route mid-run).
- New smoke scenario `desktop: developer state inspector is live and its setters use the game` (TRACE row shows the lethal trace and changes over time, SET TRACE moves the real HUD to 01:30, GRANT EVIDENCE shows unlocked records). The section notes got their own class (`developer-note`) so the stage's status line stays unique.

### 7.6 production safety (done)

- **`developer-menu.js`**: `DEVELOPER_HOSTS` (one constant at the top: `deny` = the production names, `local` = `localhost`, `127.0.0.1`, `[::1]`, `previewSuffix` = `.workers.dev`) and the pure **`isDeveloperHost(hostname)`** (deny list first, case-insensitive, a bare `workers.dev` is not a preview). `isLocalDevelopment()` keeps its name for its two callers and now means "this page's host is a developer host": so the DEV console **and the `?perf=full|lite` override** work on the Cloudflare preview URL too (useful for the owner's perf-lite test), never on production.
- **Nothing developer-only ships to a production page:** `story.js` imports only the small gate; the console, the routes, the stage, the sounds and the inspector (`js/dev/*`) are fetched by a dynamic `import()` on first use, which can only happen on a developer host.
- **Tests:** `validate-story.mjs` section "developer hosts" (5 allowed, 11 denied names including lookalikes such as `workers.dev.evil.example` and `evilworkers.dev.example.com`); smoke `desktop: developer console only on local and preview hosts, never on production` serves the game as `fsociety.filiposakkq.dev`, `filiposakkq.dev` and `example.com` (no DEV button, Shift+Alt+D does nothing, no request to `js/dev/`) and as `feature-x-fsociety.example-account.workers.dev` (button, console, dev modules fetched).
- **Unverified:** the real preview hostname format (assumed `<alias>-<worker>.<account>.workers.dev`) and whether the production Worker's own `*.workers.dev` URL is enabled. A hostname check is not access control (the console only jumps scenes: spoilers, no data).

### Phase 7 summary for the owner

What to try on the preview (after merging, or on this branch's preview URL): the DEV tab (right edge) or Shift+Alt+D opens the console; LIVE STATE at the top; JUMP TO any scene, also from a game-over panel; PLAY ANIMATION (full-screen); PREVIEW STAGE (effects inside the console); SOUND (every cue and scene; this is the easiest way to do the phase 2 listening checklist). It must **not** appear on `fsociety.filiposakkq.dev`.
