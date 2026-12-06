# Phase 9 — Extras (mobile controls, source viewer) & final polish

Read [`README.md`](README.md) first.

- **Branch:** `overhaul/phase-9-polish`
- **Depends on:** all other phases merged (this is the integration and finishing phase)
- **Plan section:** 9 (extras **4 and 5 only**; extras 6 and 8 were done in phases 2 and 4) + the "Polish" step of the plan's execution order (testing, mobile)
- **Touches:** `js/commands.js` and the terminal UI (`tty.js`, `index.html`, `styles.css`), the existing `source`/`cat page/…` commands in `level01.js` (or its phase 3 successor), repository `README.md`, `docs/overhaul/*`

## Goal

Make the game comfortable on a phone, give the player a stylized source viewer that doubles as a clue hunt, and finish with a full cross-device QA pass and documentation.

## Extra 4 — Mobile experience: soft command palette / quick-action buttons

Problem: the game is keyboard-heavy. On a phone the player must open the on-screen keyboard and type commands like `cat page/index.html`, which is slow and error-prone, and the keyboard hides half the screen.

- [ ] A **quick-action bar** docked above the on-screen keyboard (or at the bottom when the keyboard is closed), shown only on touch/coarse-pointer devices (`matchMedia('(pointer: coarse)')`) and togglable with a small button on desktop for testing (`?quickbar=1` on localhost).
- [ ] The bar shows **context-aware chips** for the commands that make sense *right now* from the command registry (phase 3): e.g. `help`, `hint`, `ls`, `cat ▸`, `board`, `source map`, `trace`, and during the trust choice `1` / `2`; after phase 4 also `scan`, `intercept`, `decrypt ▸`. Chips are generated from the registry plus each command's optional `suggest()` (e.g. `cat` offers the files from `ls`; `decrypt` offers locked evidence ids).
- [ ] Tapping a chip **types the command into the prompt and runs it** for no-argument commands. For commands with arguments (`cat`, `decrypt`, `unlock`), the chip opens a small second row of argument chips (files, ids) or places the command text in the input and focuses it for completion. `unlock` is special: the player must still *type* the key (three parts found in the page); do not offer the key as a chip.
- [ ] **Virtual keyboard handling:** use `visualViewport` (`resize`/`scroll` events) so the prompt line and the quick bar stay visible above the keyboard (`position: fixed` bottom = keyboard height). Scroll the output so the latest line is visible after each command. Also set `enterkeyhint="go"`, `autocapitalize="off"`, `autocorrect="off"`, `spellcheck="false"` (already present on the input).
- [ ] **Touch targets ≥ 44×44 px**, font ≥ 11px (the repo-wide rule), visible focus, no horizontal page scroll at 360 px.
- [ ] **Accessibility:** the bar is a `role="toolbar"` with an accessible name and arrow-key navigation; chips are real `<button type="button">`. It must **not** break the phase 1 focus rule (tapping a chip must not leave the terminal unusable; after running, return focus to the terminal input only if the keyboard was already open).
- [ ] Sound/animation: the chips use the normal command path, so the typing and command sounds play as if typed.
- [ ] A small "history" gesture: swipe left/right on the input or ↑/↓ buttons to cycle previous commands (check whether the terminal already supports arrow-key history; add it if not, because mobile users cannot press arrow keys).

## Extra 5 — Stylized, redacted `source` viewer with hidden clues

Today (verify in the code): `source` / `view-source` with no argument prints how to inspect the page; `source map` lists three files; `cat page/index.html`, `cat page/styles.css`, `cat page/js/source.js` fetch the **real** files and print only the lines that match a per-file `clue` regex, then call `caseFile.discover(...)` for `page-markup`, `page-style`, `page-script`.

New: `source` opens a **pager-style viewer** of the real page source inside the terminal:

- [ ] Fetches the real files (same `sourceFiles` map, same `fetch` with error handling) and shows them with line numbers, scrolling by touch/wheel/keys, **syntax tinted** with a few lines of tokenizer (HTML tags/attributes, CSS properties, JS keywords/strings), styled to match the terminal.
- [ ] **Redaction:** the value parts of the key layers are drawn as `█████` (`ghost`, `"shell"`, the char-code expression) until the player has discovered that layer through the *original* discovery path (or paid the hint cost). Redaction must be purely visual and happen after fetch; **the DOM text must not contain the real value while redacted** (otherwise selecting/copying/inspecting the terminal leaks it; build the redacted string from the source before inserting). The real page source (view-source, DevTools) still contains the key, that is the puzzle.
- [ ] The viewer **keeps the puzzle intact**: it must not replace "inspect the page layers". Decide with the owner whether redaction applies at all or only the "annotated" style; the safe default is: show real source, tint it, redact nothing that the existing `cat` already prints, and add *extra* hidden clues/flavor (below).
- [ ] **Hidden clues** (fits the story, easy on mobile): extra comments in the HTML/CSS/JS source (not the key) that the viewer highlights as `[!]` markers when found, feeding `caseFile.discover(...)` for new evidence (`INTEL`/`SIGNAL`, phase 4 schema) and a few lore lines (the erased people, the `sdb9` partition). Keep them short and in character; make sure adding comments to `index.html`/`styles.css`/JS does not disturb `getLevel01Key()` (it reads one `<meta>` and one CSS custom property) or the clue regexes.
- [ ] Commands: `source` (list files), `source <file>` (open viewer), `q` or `Esc` or a visible [CLOSE] button to leave the viewer; works with the quick-action bar and keyboard. It is a modal pager: ensure the session/abort model closes it on reboot.
- [ ] Accessibility: the viewer is a scrollable region with `role="region"`, an accessible name, `tabindex="0"`, and a plain-text fallback (the same lines as text) for screen readers; no animated typing in it.

## Final polish and QA

- [ ] **Full regression:** run the complete smoke suite plus the new tools (`tools/smoke.mjs`, `audio-lint.mjs`, `perf.mjs`, `validate-story.mjs`, `check-fonts.sh`, `check-animations.mjs`) on desktop, 390×844 and 360×740 viewports, with reduced motion, in Chromium and (if available in the environment) Firefox and WebKit via Playwright.
- [ ] **Accessibility audit** of the whole game: keyboard-only playthrough, screen-reader snapshot of each screen, contrast re-check, focus order, no keyboard trap, announcements (phase 1 `sr-announcer`), dialogs (launch, power/game over, case board, dev panel). If `axe-core` can be installed, run it on each screen and record the result.
- [ ] **Edge cases:** resizing during boot, rotating a phone, tab hidden/visible mid-trace (the trace continues, per the README; rain pauses), reload mid-game (the game restarts from the launch screen; session persistence is out of scope), rapid reboot spam, an ad blocker blocking the audio file (graceful message, game still playable), a browser without Web Audio (graceful).
- [ ] **Docs:** update the repository `README.md` (fsociety00 section) to the final controls and behavior (commands list, quick actions, `source` viewer, the board mechanics, perf-lite, accessibility notes). Keep `docs/overhaul/` as history; mark every tracker row `merged` and add a short "what changed" summary at the top of `docs/overhaul/README.md`.
- [ ] **Cleanup:** remove dead code and unused CSS (use CSS coverage), unused cues, leftover debug logs; make sure `tools/` has its README and is not deployed (only `sites/*/public` is).
- [ ] **Deploy check:** verify with the owner that both Cloudflare projects build from `sites/main` and `sites/fsociety00` (root directory settings) and that preview deploys work for the branch.

## Explicitly skipped (owner declined; do not build)

Extra 1 Konami code, extra 2 session persistence (`localStorage`), extra 3 sound toggle, extra 7 CRT curvature.

## Verification

- [ ] On a real phone (owner): quick-action bar usable, keyboard does not hide the prompt, board and viewer usable one-handed.
- [ ] Headless: quick-action bar appears with `pointer: coarse` emulation (Playwright `hasTouch: true`, `isMobile: true`), chips run commands, argument chips work, `unlock` is not offered as a chip.
- [ ] `source` viewer: opens each file, redaction does not leak (assert the DOM text does not contain the redacted value), closes cleanly on Esc, on reboot and via the button.
- [ ] The three-layer key can still be found by the original methods (view-source, `cat`, hints) and the win condition works.
- [ ] Final tracker updated; owner sign-off recorded in the decisions log.

## Done when

Mobile play is comfortable, the source viewer is in and the puzzle is intact, all tools pass on all viewports, documentation is current, and every phase in the tracker is `merged`.

## Checkpoint log

Commit and push after **every row** (see "Checkpoints" in the master README). Update the row (status `todo` / `in progress` / `done` / `wip` / `skipped`, short commit hash, one line of notes) in the same push. Add rows if you split a step. A Claude resuming this phase continues at the first row that is not `done`.

| Step | Status | Commit | Notes |
|---|---|---|---|
| 9.1 Quick-action bar (extra 4) | done | 3203f57 | `js/quickbar.js` + `registry.chips(env)`; chips run through the terminal, argument rows for cat/dump/decrypt, `unlock` only fills; touch devices or `?quickbar=1` on dev hosts; smoke |
| 9.2 Virtual keyboard handling, touch targets, command history | done | 82992e3 | `visualViewport` lifts the bar above the keyboard (`--keyboard`); every game control ≥ 44 px on touch (audited at 360x740); ↑/↓ history + ↑ ↓ ⏎ chips; smoke |
| 9.3 Source viewer (extra 5) | done | 824fd39 | `source <file>` pager (`js/source-viewer.js`): real source, line numbers, tint; key values redacted before the DOM until found; closes on q/Esc/[CLOSE], abort, trace end; validate-story + smoke |
| 9.4 Hidden clues | done | 51e863e | three [!] margin notes (index.html, styles.css, js/source.js) → SIGNAL records e20–e22 via the viewer; fixed a 9.3 leak (the styles.css comment named the second key part); stricter leak checks; story bible updated (also the phase 6 ending) |
| 9.5 Full regression + cross-browser | done | (WebKit: this push) | Chromium 56/56 at desktop sizes, 390x844 and 360x740; Firefox 56/56 (muted); fixed a dev-only race (board jump covering the console) and two Firefox test issues; perf 60 fps, 0 dropped at 4x throttle; audio-lint, validate-story, fonts, animations ok. WebKit 52 passed + 4 skipped (no Web Audio there), and a Safari focus bug fixed |
| 9.6 Accessibility audit + edge cases | done | (this push) | axe clean on all 8 screens at 1280x800 and 390x844 (label-in-name, scrollable regions, 4 contrast fixes); no-Web-Audio INITIALIZE bug fixed; 6 edge-case smoke scenarios; full smoke 56/56 |
| 9.7 README/docs update + cleanup + deploy check | done (deploy check: owner) | (this push) | root README fsociety00 section rewritten; overhaul summary on top of the master README; state docs current; CASE FILE tab no longer covers terminal text; no dead CSS, cues or debug logs found; full smoke 56/56, axe clean; deploy check and "every phase merged" wait for the owner |

## Implementation notes

_(Keep a **Resume point** block first. It is advisory and goes stale, so write it at the **start of every session** after re-deriving the state from the code, and again if you stop early: branch + head commit, `last green commit`, step in progress, anything broken or half-edited, failing tests, next command. Mark the previous block `(historical)`. Then append here)_

### Resume point (2026-12-03, phase merged)

- **Phase 9 is merged** (PR #21, squash `9cde29f`), after phases 5–7 (#16, #17, #18), at the owner's request and before the device test. The worktree `E:\Website\.claude\worktrees\phase-9` is no longer needed for phase 9.
- Left for the owner: check that production built `main` (only phase 5 had a build when checked; see `deploy.md`, "Known"), the phone and desktop test on production (`owner-test-checklist.md`, phases 5, 6, 7, 9), and the open wording drafts (margin notes, game-over lines).
- Next work (owner decisions): a **Level 02** story draft for approval before any code (decision 2026-11-30), and phase 8 (main site, not started).
- Update 2026-12-06: phase 8 is merged too, and production serves phase 9 (`/js/quickbar.js` loads). Found in the docs pass: `node tools/validate-story.mjs` fails on `main` since this phase (`document is not defined` from `casefile.js` `updateTrigger()`); see "Known issues carried over" in the master README. Fixed in the tool the same day (`tools/checks-and-langs`).

### Resume point (2026-12-03, after 9.7) (historical)

- Phase 9 is complete apart from what only the owner can do (WebKit ran after the owner allowed it in AVG: 52 passed, 4 skipped): the Cloudflare deploy/preview check, the device tests, and merging the stacked PRs (#16 ← #17 ← #18 ← phase 9). Last green: the 9.7 commit (full smoke 56/56, axe clean at both sizes). The phase 9 PR is stacked on `overhaul/phase-7-devpanel`.

### Resume point (2026-12-03, after 9.5) (historical)

- 9.1–9.6 done (9.5 without WebKit: ask the owner before running it, it plays sound out loud). Last green: the 9.5 commit (Chromium full 56/56 at three sizes, Firefox 56/56). Next: **9.7** (root README fsociety section, overhaul summary, cleanup check, stacked PR on `overhaul/phase-7-devpanel`).

### Resume point (2026-12-03, after 9.6) (historical)

- Branch `overhaul/phase-9-polish` in the worktree `E:\Website\.claude\worktrees\phase-9`, stacked on phase 7 (nothing merged). 9.1–9.4 and 9.6 done; last green: the 9.6 commit (full smoke 56/56, Chromium, desktop sizes). Next: **9.5** (smoke `--viewport=390x844` and `360x740`, Firefox muted; **WebKit only after asking the owner**: it plays sound out loud), then **9.7** (root README fsociety section, cleanup, stacked PR on `overhaul/phase-7-devpanel`).

### Resume point (2026-11-30, 9.5/9.6 in progress (wip)) (historical)

- Branch `overhaul/phase-9-polish` in the worktree `E:\Website\.claude\worktrees\phase-9`, stacked on phase 7 (PR #18 ← #17 ← #16; nothing merged; the owner has not tested phases 5 to 7). 9.1–9.4 done (last green: `51e863e`, full smoke 50/50). This wip commit adds tooling only; **no game code changed since `51e863e`**.
- Downloads (owner OK, 2026-11-30): Playwright Firefox 1543 + WebKit 2359 in `E:\pw-browsers` (run with `PLAYWRIGHT_BROWSERS_PATH=E:\pw-browsers`), `axe-core` in `E:\node-tools\node_modules`.
- **9.5 status:** `node tools/smoke.mjs --viewport=360x740` (phone-sized scenarios only are resized): the phone scenarios passed; the desktop board scenarios must keep their size (they assert the wide layout). Firefox and WebKit runs were **stopped** because they played the game's audio through the owner's speakers; Firefox is now muted (`media.volume_scale`), **WebKit cannot be muted**: ask the owner before running it (or run it when they are away). No browser results recorded yet.
- **9.6 findings (`node tools/a11y.mjs`), fixes to apply next:** (1) `.logo.done::after` (5.7's sweep layer) ends below the logo, invisible but still catching clicks/selection, and makes axe read a false 3.72:1 contrast on the lines after the logo: add `pointer-events: none` and `visibility: hidden` in the last `logo-sweep` keyframe; (2) label-in-name: `casefile.js updateTrigger` aria-label → `CASE FILE ${pad2(n)}: open the evidence board, n evidence items`; `developer-menu.js` DEV aria-label must start with "DEV"; `board-ui.js` map node aria-label must start with its visible text (code, title, state) then the hint; (3) scrollable-region-focusable: in `board-ui.js pane()`, give the `trace` and `intercept` pane bodies `tabIndex = 0` + `aria-labelledby` their heading, and `.case-detail` `tabIndex = 0` + a name. Then rerun `tools/a11y.mjs` (also at `--viewport=390x844`).
- **Edge-case bug found, not fixed:** `audio.js unlock()` throws synchronously when the browser has no Web Audio (`ensureContext`), so INITIALIZE would fail there: catch it, run silently. Then add smoke scenarios: no Web Audio + blocked mp3 still playable; resize/rotate during boot; hidden tab mid-trace keeps counting; reload mid-game; rapid REBOOT clicks.
- Then 9.7: root README (fsociety section), docs/tools README for `a11y.mjs`, `--browser`, `--viewport`, cleanup, open the stacked PR (base `overhaul/phase-7-devpanel`).

### Resume point (2026-11-30, after 9.4) (historical)

- Branch `overhaul/phase-9-polish` in the worktree `E:\Website\.claude\worktrees\phase-9`, stacked on `overhaul/phase-7-devpanel` (PR #18, on #17, on #16; nothing merged; the owner has not tested phases 5 to 7). The owner works on the main site in `E:\Website` at the same time: stay in the worktree. 9.1 to 9.4 done and pushed. Next: **9.5** full regression (desktop, 390x844, 360x740, reduced motion; Firefox/WebKit need a download: ask the owner first, install on E:), then 9.6 (accessibility audit, `axe-core` needs a download too; edge cases) and 9.7 (README/docs, cleanup, deploy check with the owner). Phase 9's "every phase merged" parts wait for the owner. Last green: the 9.4 commit (full smoke).
- Local setup: see "Working locally" in the master README.

### Resume point (2026-11-30, after 9.3) (historical)

- Branch `overhaul/phase-9-polish` in the worktree `E:\Website\.claude\worktrees\phase-9`, stacked on `overhaul/phase-7-devpanel` (PR #18, on #17, on #16; nothing merged; the owner has not tested phases 5 to 7). The owner works on the main site in `E:\Website` at the same time: stay in the worktree. 9.1 to 9.3 done and pushed. Next: **9.4** (hidden clues in the page source: short in-story comments marked [!] by the viewer, feeding new INTEL/SIGNAL evidence; must not disturb `getLevel01Key()` or the `cat` clue regexes). Last green: the 9.3 commit (full smoke).
- Local setup: see "Working locally" in the master README.

### Resume point (2026-11-30, after 9.2) (historical)

- Branch `overhaul/phase-9-polish` in the worktree `E:\Website\.claude\worktrees\phase-9`, stacked on `overhaul/phase-7-devpanel` (PR #18, on #17, on #16; nothing merged; the owner has not tested phases 5 to 7). The owner works on the main site in `E:\Website` at the same time: stay in the worktree. 9.1 and 9.2 done and pushed. Next: **9.3** (the `source <file>` pager: real source, line numbers, tint, redaction of key parts until found, no leak in the DOM). Last green: the 9.2 commit (full smoke).
- Local setup: see "Working locally" in the master README.

### Resume point (2026-11-30, after 9.1) (historical)

- Branch `overhaul/phase-9-polish` in the worktree `E:\Website\.claude\worktrees\phase-9`, **stacked on `overhaul/phase-7-devpanel`** (PR #18, on #17, on #16; nothing merged; the owner has not tested phases 5 to 7). The owner works on the main site in `E:\Website` at the same time: stay in the worktree. 9.1 done and pushed. Next: **9.2** (`visualViewport` keyboard handling, touch targets, command history with ↑/↓ and buttons). Last green: the 9.1 commit (full smoke).
- Phase 9 depends on every phase being merged, including phase 8 (main site, not done): 9.5–9.7's "everything merged" parts wait for the owner.
- Local setup: see "Working locally" in the master README.

### 9.1 quick-action bar (done)

Re-verified first: the registry (`js/commands.js`) already knows which commands are valid now (`available(env)`, `listed(env)`), and the terminal (`tty.js`) has one input with `enterkeyhint=go`, `autocapitalize=off`, `autocorrect=off`, `spellcheck=false`. The trust choice and the `./ghost.sh` prompt already use tappable buttons (`choices.js`), so they get no chips.

- **`commands.js`**: an optional `chip` field (`{ label?, text?, args?(env), fill?, show?(env) }`) and **`registry.chips(env)`** (commands with a chip that are available and listed now). Chips: `help`, `ls`, `cat ▸` (this route's files; the page layers only after `source map` ran, tracked in `env.play.sourceMapped`, so the bar never skips that hint step), `unlock` (**fill only**: types `unlock ` and focuses the input; the key is never a chip), `hint`, `trace` (`trace --status`), `board`, `source map`, `verify relay` / `isolate watcher` (their route only), `scan`, `intercept`, `dump ▸` (known files), `decrypt ▸` (locked encrypted records' codes), `connect` (fill). No chip for the watcher route's `abort` (it is a trap; a one-tap trap would change the game).
- **`js/quickbar.js` `createQuickBar({ run, fill })`**: a `role="toolbar"` bar (`aria-label` "Quick commands"), real `<button type="button">` chips, one tab stop with arrow/Home/End navigation, a second row with `◂ back` for arguments. Chips prevent `pointerdown` focus, so a tap never opens or closes the on-screen keyboard; the run goes through the terminal (`tty.submitText`: same echo, same `command-submit` sound). With no argument to offer, the command runs bare and explains its usage.
- **`tty.js`** owns it: `readCommand({ chips })` shows the bar while the command is awaited and every settle (submit, abort, session abort, close) hides it, so a reboot or game over leaves no bar. New `submitText(text)` and `fill(text)`. `story.js` turns it on for `(pointer: coarse)` devices, or with `?quickbar=1` on developer hosts (desktop testing); its session wrapper now passes `readCommand` options through.
- **CSS** `.quickbar`: fixed to the bottom, one row that scrolls sideways itself (the page never does: `scrollWidth` 390 at 390 px), chips 44 px tall, 14 px text; `body.quickbar-visible .screen` keeps the prompt above it. Keyboard-aware positioning is 9.2.
- New smoke scenarios `mobile: quick-action bar runs commands, offers arguments, never the key` and `desktop: no quick-action bar without a touch screen`. Screenshot checked at 390x844. **Unverified on a real phone.**

### 9.2 keyboard, touch targets, history (done)

- **On-screen keyboard:** `quickbar.js` follows `visualViewport` (`resize`, `scroll`): the covered height (`innerHeight - visualViewport.height - offsetTop`) lifts the bar with a `translateY` and is written to `body --keyboard`, which `body.quickbar-visible .screen` adds to its bottom padding, and the terminal scrolls its newest line back into view. Only a real change of the covered height does that, so it never fights the player's own scrolling. **Unverified:** a headless browser has no on-screen keyboard; the owner must check it on a phone (iOS Safari and Chrome on Android behave differently).
- **Touch targets:** a Playwright audit at 360x740 with a touch screen listed every game control under 44 px: the trust cards (36), the board's CLOSE (40), its evidence rows (36), its map controls (40) and the prompt line (23, the invisible input covers it). A `@media (pointer: coarse)` block makes all of them at least 44 px; the desktop look is unchanged. Re-audit: launch, trust choice, puzzle and board all clean; no horizontal page scroll at 360 px. Fonts were already ≥ 11 px.
- **Command history** (`tty.js`; the main terminal had none, only the board's command line): ArrowUp / ArrowDown, bash-like, deduplicated, 50 entries, kept for the page's lifetime; `historyStep(±1)` and `history()` on the terminal. The quick bar starts with **↑ ↓ ⏎** chips (aria-labels "Previous command", "Next command", "Run the prompt"): the arrows recall a command into the prompt without opening the keyboard, ⏎ runs it. (No swipe gesture: two buttons do the same and are discoverable.)
- New smoke scenario `reduced: ArrowUp and ArrowDown walk the command history`; the phone scenario now also recalls with ↑ and runs with ⏎.

### 9.3 source viewer (done)

Re-verified first: `source` with no argument printed how to inspect the page, `source map` listed the three page files, and `cat page/index.html|styles.css|js/source.js` fetched the real files, printed the lines matching a `clue` regex and discovered `page-markup` / `page-style` / `page-script`.

- **Commands:** `source` and `source map` both list the page files now (`source` with no argument used to print instructions) and add "or view it with: source <file>"; **`source <file>`** (`index.html`, `styles.css`, `js/source.js`, with or without `page/`) opens the viewer. `cat` is unchanged. The quick bar's chip is `source ▸` (`map`, plus the three files once the map was shown).
- **`js/source-viewer.js`**: `openSourceViewer({ name, text, session, signal })` draws a fixed pager over the terminal (no animation): header with the file name and [CLOSE] (44 px), a focusable `role="region"` body with an accessible name, line numbers (`aria-hidden`), and a light tint (`tint(line, kind)`: comments, strings, HTML tags/attributes, CSS properties, JS keywords). It closes on `q`, Escape, [CLOSE], the session aborting (reboot, developer jump) and the trace running out (`trace.onEnd` aborts `play.viewer`). It starts below the docked trace HUD (the HUD covered [CLOSE] in the first version; the clock stays visible).
- **Redaction (owner decision 2026-11-30):** `LEVEL01_SOURCE_FILES[...].redact` holds regexes whose second group is the key value (the regexes never contain the value). `redact(text, rules)` turns each value into █ of the same length **on the fetched text, before any DOM is built**, unless that layer's evidence has been found the normal way (`cat page/...`, or the last hint for layer 3). The real page source (view-source, DevTools) still contains the key: that is the puzzle.
- **A bug found by the test and fixed:** a viewer closed by a developer jump resolved its promise, so the aborted run's shell loop went on and called `readCommand` again, competing with the new run's prompt for the same input (the next command vanished). The `source` command now calls `session.throwIfAborted()` after the viewer closes.
- **Tests:** `validate-story.mjs` "source viewer" (on the real files: every redaction rule still matches, the redacted text contains no key value, lengths are kept, tinting is lossless on every line); smoke `reduced: source viewer redacts until found, never leaks, closes on Esc, abort and trace end` (no key value in the viewer's DOM text for all three files before discovery, the found layer is shown after `cat page/index.html`, [CLOSE], a developer jump, and the trace running out with the TRACED sequence starting).
- **Not done:** the plan's "scroll by touch/wheel/keys" is the browser's own scrolling of the focused region (arrow keys, Page Up/Down, wheel, touch); there is no separate plain-text copy for screen readers because the viewer's text already is plain text in reading order (numbers are hidden from them).

### 9.4 hidden clues (done)

- **Three margin notes**, comments marked `[!]` in the real page files, placed away from the key lines (the `cat` clue regexes and `getLevel01Key()` are untouched; the full smoke still wins the game): `index.html` (after `<title>`) "the list was not written to be read. it was written to be forgotten.", `styles.css` (top) "4096 rows erased. one is still pending.", `js/source.js` (top) "every name on the list was a session once. so is yours." Lore only: the erased list and record 4097 (story bible sections 2, 4, 5), no key part, no author. **Wording is a draft for the owner to approve.**
- **New evidence** (`story-data/evidence.js`): SIGNAL records `margin-markup` (e20), `margin-style` (e21), `margin-script` (e22), group MARGIN NOTE, `found: 'cat'` (a command reads them), linked to their page layer and to the erased list, placed at free map spots. `LEVEL01_SOURCE_FILES[...].margin` names each; `source <file>` discovers it the first time it shows a file containing `MARGIN_MARK` (`[!]`) and prints `[!] margin note found: added to the case file`. The viewer highlights those lines (`.source-clue`, amber). `cat page/...` still prints only the key lines, so the notes are a reward for using the viewer.
- **A leak in 9.3, found here and fixed:** `styles.css` also has the comment `sdb9 :: layer 2/3 :: …` naming the second key part, and 9.3's rules only redacted the custom property's value, so the viewer showed it before the layer was found. The tests had passed because they only looked for the quoted value. Now a second rule redacts that comment, `validate-story.mjs` fails if any line mentioning `sdb9` still shows a key value after redaction, and the smoke checks both forms for every file (it also checks each margin note is marked and found exactly once).
- **Story bible:** the margin notes are recorded (section 4), the case file list mentions e10 to e22, and the failed-endings entry now describes phase 6's TRACED sequence and the shared panel (phase 6 had left the old "SIGNAL LOCATED" text there).

### 9.6 accessibility audit and edge cases (done)

- **axe-core** (`node tools/a11y.mjs`, WCAG 2.1 A/AA rules, reduced motion) on launch, boot, trust choice, Level 01 shell, case board, source viewer, developer console and game-over panel: **no violations** at 1280x800 and at 390x844. Fixed:
  - *label-in-name*: the CASE FILE button's name starts with its visible text (`CASE FILE 03: open the evidence board, 3 evidence items`; a space between its two spans, which the grid hides), the DEV tab's name starts with "DEV", and each map node's name is its visible code, title and state, then what a tap does (spaces between the spans for the same reason).
  - *scrollable regions*: the board's trace and intercept pane bodies and the record detail scroll without a focusable child, so they got `tabindex="0"` and a name.
  - *contrast*: the dim text (`.output .dim`, `.prompt`) inherited the body's bright green glow, which put the halo behind it at 3.7:1: dim text has no glow now. The DEV tab's resting opacity 0.56 → 0.75 (3.6:1 → over 4.5:1), the HUD's `TRACE ETA` label is at full opacity (was 4.3:1 on its red glow). The 5.7 logo sweep layer ends hidden and ignores the pointer (the old resume note blamed it for the contrast finding; measuring showed it was the glow).
- **Bug fixed:** `audio.js unlock()` threw synchronously without Web Audio, so INITIALIZE did nothing in such a browser. It now warns once and the game runs silently (every cue path already checks for a context).
- **Edge-case smoke scenarios** (all pass): an ad blocker blocks the voice clip → still winnable; no Web Audio plus a blocked clip → still winnable (fails without the fix); rotating and resizing a phone during the boot (one run, one HUD, no sideways scroll); a hidden tab keeps the trace counting (it uses wall time; hidden is simulated with `visibilitychange`, a headless tab cannot really be hidden); reload mid-game starts over at the launch screen; rapid REBOOT clicks (a burst plus clicks during the reboot) start one clean run.
- **Not checked:** a real screen reader, keyboard-only play on a phone, the rain really pausing in a hidden tab (code path only, `rain.js` listens for `visibilitychange`). Visual change for the owner to look at: dim lines and the prompt lost their faint glow.

### 9.5 full regression and cross-browser (done)

- **Chromium:** `node tools/smoke.mjs` 56/56; `--viewport=390x844` and `--viewport=360x740` 56/56 each (only the phone scenarios change size; the desktop board scenarios keep theirs). Reduced motion is part of the suite.
- **Firefox** (`--browser=firefox`, muted with `media.volume_scale`): 56/56 with `--jobs=6`. With the default 14 pages at once, a few real-time scenarios ran past their 90 s limit: load, not a regression. Found on the way:
  - a real, developer-only race: the `board` jump opens the board a moment after the jump, so a console reopened in that moment ended up under the board (stuck until Esc). `js/dev/routes.js` now skips opening the board when the console is open again. Chromium only passed by timing.
  - test-side: Firefox reports the blocked clip as `NS_ERROR_FAILURE` (a scenario's `allowConsole` now also covers request failures, so only those two scenarios excuse the clip), and the phone-map pan check now waits up to 3 s for the pan instead of checking a single frame.
- **perf** (`tools/perf.mjs`, 390x844, 4x CPU throttle): boot and puzzle idle at 60 fps, 0 dropped frames, main thread 8.5 % / 14.6 % busy. **audio-lint** 0 problems, **validate-story** ok, **check-fonts** ok, **check-animations** ok.
- **WebKit (2026-12-03, owner OK):** the first run was blocked by the owner's antivirus (AVG); after the owner allowed `E:pw-browsers`, `--browser=webkit --jobs=4` passed: **52 passed, 4 skipped, 0 failed**. Playwright's Windows WebKit has no Web Audio, so the game runs its 9.6 silent path there and the 4 scenarios that need an AudioContext (`webAudio: true`) are skipped with a printed SKIP line; its no-Web-Audio warning is allowed in WebKit runs only. Found and fixed: **a real Safari bug**: Safari does not focus a clicked button, so closing the board returned focus to `<body>` instead of the CASE FILE button (`board-ui.js` now falls back to the button). Test-side: the hostname scenario used `route.fetch`, which throws in WebKit and crashed the whole run; it now fetches through Node. With 6 pages at once some real-time scenarios overran their timeouts (load; alone they pass).
- **Not done:** real Safari on iPhone/Mac (the owner, on the preview), and anything audible in WebKit, real devices, and the Firefox/Safari `cancelAndHoldAtTime` fallback in `audio/render.js` is still unheard (Firefox runs it now, silently: no errors).

### 9.7 docs, cleanup, deploy check (done; deploy check waits for the owner)

- **Root `README.md`:** the fsociety00 section describes the game as it is now: flow, skip, trace times, the command list, the source viewer, the case file, phones (quick bar, 44 px, perf-lite), accessibility, developer tools. Its claims were checked against the code (`?perf=` only on developer hosts; the output log is `aria-live="off"` and speaks through announcements).
- **`docs/overhaul/README.md`:** a "what changed" summary on top. The tracker rows are **not** marked `merged`: nothing after 4b is merged, and phase 8 has not started.
- **Mobile polish (carried-over issue):** at 390 px the CASE FILE tab covered the end of long terminal lines (measured: text to x 364, tab from 344). `casefile.js` sets `body.case-available` while the tab shows, and `#screen` then keeps a 52 px right strip free (desktop too: the tab overlapped there as well, 1228 vs 1234). Still open: the docked HUD covers the topmost visible line when the output is scrolled to the top (small; the newest lines are at the bottom).
- **Cleanup:** no `console.log` left except the puzzle's own (`js/source.js`); every CSS class in `styles.css` is used (the unmatched names are built at runtime: `is-${state}`, `case-pane--${id}`); audio-lint reports every cue in the registry; `tools/` is outside `sites/*/public`, so it is never deployed.
- **Deploy check:** not done (needs the owner's Cloudflare dashboard): both Workers build from `sites/main` and `sites/fsociety00`, and the preview of this branch works.
