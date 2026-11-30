# Phase 6 — Trace expiration: the "TRACED" game over

Read [`README.md`](README.md) first.

- **Branch:** `overhaul/phase-6-traced`
- **Depends on:** phases 1, 2, 3 and 5 merged (session/abort, the traced cues and `ambient-traced` bed, story engine, `cascade()` and glitch effects). Phase 4's topology module is reused if it is merged.
- **Plan section:** 6 (Trace expiration — "TRACED" game over)
- **Touches:** `js/story.js` or the story data for endings (`gameOver`, `watcherTakeover`), `js/trace.js` hook (`onEnd`), `index.html` + `styles.css` (power panel / game-over panel), `js/audio` cue wiring

## Goal

When the trace reaches `00:00` a full, dramatic, cinematic sequence plays: the system "identifies the source", a remote operator takes over the terminal, then everything corrupts, hard-cuts to black and a **GAME OVER — YOU WERE TRACED** panel offers `[ REBOOT SYSTEM ]`. This replaces the generic game over for the `'TRACE COMPLETE'` reason; other reasons (`LOCKED OUT`, `SESSION COMPROMISED`, dev tests) keep their own, shorter variants.

## Hard safety rule

The sequence mentions location, IP and coordinates for drama. **All of it is fictional or redacted. Never fetch, derive or display the player's real IP, location, device or any personal data** (no `fetch` to IP/geo services, no `navigator.geolocation`, no timezone-derived city, no user agent echo). Use documentation-range addresses (`203.0.113.x`, `198.51.100.x`, `192.0.2.x`) and `█` redaction bars. Add a test that fails the build if the sequence code references `geolocation`, `fetch(`/`XMLHttpRequest` or `Intl.DateTimeFormat().resolvedOptions().timeZone`.

## Current state (baseline `8ea680b`)

- `trace.js`: when `secs` hits 0 the HUD gets `expired`/`TRACE COMPLETE` and calls `api.onEnd` once (phase 1 also stops the interval).
- `level01.js` sets `state.over = 'TRACE COMPLETE'` when the trace ends and the loop calls `gameOver(trace, state.over)`; the story intro also uses the trace.
- `story.js`: `gameOver(trace, reason)` shows the shutdown sequence overlay (`#shutdownSequence`) and then the power panel (`#powerPanel`, dialog since phase 1) with `[ REBOOT SYSTEM ]` (`#restartControl`). `watcherTakeover(trace)` is a related takeover scene on the Watcher route. `caseFile.setFailureOutcome(reason)` records the outcome.
- Re-read these functions before designing: reuse what fits, do not duplicate.

## The sequence (from the plan; text can be polished, structure stays)

```text
[TRACE COMPLETE]

> CONNECTION SOURCE IDENTIFIED
> TRIANGULATING...

  ██████████████████████████ 100%

  LOCATION: ██████████, ██
  IP: 192.168.1.███ → [YOUR REAL NODE]     <- keep it fictional/redacted, see the safety rule
  COORDINATES LOCKED

> INITIATING REMOTE TAKEOVER...

[System control transferred to remote host]
[Keylogger deployed — PID 6667]
[Filesystem mounted read-only]
[Session recorded to /dev/null]

guest@fsociety00:~$ echo "I can see you."
> You don't type this.

guest@fsociety00:~$ cat /etc/shadow
> ACCESS GRANTED

CONNECTION SEVERED BY REMOTE HOST.
```

Then: **screen corruption cascade → hard cut to black → GAME OVER panel** with "YOU WERE TRACED" messaging and a REBOOT option.

### Beats and timing

| Beat | What happens | Cues (phase 2) / effects (phase 5) |
|---|---|---|
| 0. Expiry | HUD hits `00:00`, input is locked (`terminal.abort()` so the pending `readCommand` unwinds), ambient switches to `ambient-traced` | `trace-expire` (flatline + noise), `setScene('intrusion')` |
| 1. Identification | `[TRACE COMPLETE]`, then `CONNECTION SOURCE IDENTIFIED`, `TRIANGULATING...` with a progress bar that fills fast | `traced-alert` alarm, `progress-*` |
| 2. Lock-on | Fictional/redacted location + IP + `COORDINATES LOCKED`. Optionally render the phase 4 ASCII topology with every hop lit and the last node resolving to `[ YOUR NODE ]` | `breach-alert`, flash (≤ 3/s) |
| 3. Takeover | Status lines print one by one (`System control transferred…`, keylogger, read-only filesystem, `Session recorded to /dev/null`). The prompt becomes un-typeable | `system-takeover` |
| 4. The remote hand | The remote host **types on the player's prompt by itself**: `echo "I can see you."` appears character by character at an uneven human tempo, answer `> You don't type this.`; then `cat /etc/shadow` → `> ACCESS GRANTED`. The player's own keystrokes are ignored (show a subtle `input locked` flicker, but do not trap keyboard focus for assistive tech: the dialog/focus rules from phase 1 still apply) | `key-tick` variants, `cmd-fail`/`cmd-run` |
| 5. Severed | `CONNECTION SEVERED BY REMOTE HOST.` | `session-kill` |
| 6. Cascade | Corruption cascade: text breaks into scramble, RGB split, slice, roll, rain intensifies, then everything tears away | phase 5 `cascade()`, `corrupt`, `gfx('slice'/'roll'/'rgb')` |
| 7. Hard cut | Instant black. Silence for about 1.2 s (stop all audio abruptly; leave a faint bed tail only if it reads better). The silence is part of the effect | audio hard stop |
| 8. Aftermath | GAME OVER panel fades in: **YOU WERE TRACED**, short subtitle ("They found you."), session stats from `caseFile.snapshot()` (route, evidence found, hints used, time survived), and `[ REBOOT SYSTEM ]`. Keep the existing power-panel styling or evolve it | `ambient-traced` low bed or silence |

Total length: about 25–35 seconds. It must be **skippable after the first viewing within a session** (hold/tap to jump to the aftermath panel), because players will see it repeatedly.

### Variants for other failure reasons

Keep the existing shorter sequences for `LOCKED OUT`, `SESSION COMPROMISED` and `DEVELOPER SHUTDOWN TEST`, but route all of them through the same panel component so the aftermath screen looks consistent (different headline: e.g. `LOCKED OUT`, `SESSION COMPROMISED`). The new full sequence is **only** for `'TRACE COMPLETE'`.

### Evidence interplay (phase 4)

If the board is merged: at expiry, evidence not yet decrypted becomes `COMPROMISED` in the final snapshot (the aftermath stats can list "evidence lost").

## Tasks

- [x] Sequence as story-engine data (phase 3 nodes) with `run` nodes for the typed-by-remote beats and the cascade; no ad-hoc timers (use the session)
- [x] Input lock during the remote typing; `terminal.abort()` on expiry
- [x] Cascade → hard cut → aftermath panel; reboot returns to a clean state (phase 1 abort model)
- [x] Panel component shared by all failure reasons; stats from `caseFile.snapshot()`
- [x] Skip-after-first-view
- [x] Reduced-motion version: same text beats and timing of the *text*, but no flicker/cascade (replace with a simple fade to black); keep flashes ≤ 3/s
- [x] Safety test (no geolocation/fetch/timezone use) in `tools/validate-story.mjs`
- [x] Update `docs/overhaul/audio-cues.md` for the cues used

## Out of scope

Redesigning other endings, a sequel, the dev panel (phase 7 will add a jump to this scene; keep a stable route name like `traced` in `runDeveloperRoute`).

## Verification

- [x] Smoke test passes; add a run that lets the trace expire (use the dev route or shorten the trace through the trace API in test mode) and asserts the sequence text order, the final panel, and a clean reboot.
- [x] Reboot 5 times in a row: no duplicated sequences, no leftover audio, no timers (`session.pending() === 0`).
- [x] 390×844 screenshots of each beat; text is readable and nothing overflows.
- [x] Reduced motion run passes with the simplified visuals.
- [ ] The owner reviews the feel and audio (hard cut silence, alarm loudness).

## Done when

Letting the trace run out plays the full TRACED sequence from the plan with redacted/fictional data only, the aftermath panel and reboot work, and the other failure reasons share the same panel.

## Checkpoint log

Commit and push after **every row** (see "Checkpoints" in the master README). Update the row (status `todo` / `in progress` / `done` / `wip` / `skipped`, short commit hash, one line of notes) in the same push. Add rows if you split a step. A Claude resuming this phase continues at the first row that is not `done`.

| Step | Status | Commit | Notes |
|---|---|---|---|
| 6.1 Sequence as story-engine data | done | 3e34d98 | `story-data/traced.js`, run by `runSequence` (own engine, same session); validated + dry-run in `validate-story`; smoke expiry scenarios pass |
| 6.2 Input lock + remote typing beats | done | ab470f1 | prompt already closed at expiry; one quiet `[input locked ...]` notice on the first key during the takeover, no focus moved; smoke checks order + one notice |
| 6.3 Cascade, hard cut, aftermath panel | done | c7a82b7 | `fx.cascade` → `hardCut` (stopAll, HUD + vignette removed, 1.2 s black silence) → power panel as GAME OVER // YOU WERE TRACED; smoke expiry 2/2 |
| 6.4 Shared panel for all failure reasons + stats | done | fde3aa5 | every reason ends in `showAftermath` with its headline + stats (route, evidence read / lost, hints, time survived); `aftermathStats` tested in validate-story; full smoke |
| 6.5 Skip after first view + reduced-motion version | done | b6339a3 | `HOLD TO SKIP SEQUENCE` from the 2nd showing in a page; reduced motion keeps the game-wide rule (pauses collapse), no cascade; smoke 40/40 |
| 6.6 Safety test + audio-cues.md | done | (this push) | identity/address safety test in validate-story (with self-test); audio-cues.md; 390x844 shots of every beat; 5 reboot rounds clean; full smoke 40/40 |

## Implementation notes

_(Keep a **Resume point** block first. It is advisory and goes stale, so write it at the **start of every session** after re-deriving the state from the code, and again if you stop early: branch + head commit, `last green commit`, step in progress, anything broken or half-edited, failing tests, next command. Mark the previous block `(historical)`. Then append here)_

### Resume point (2026-11-30, phase 6 finished)

- Branch `overhaul/phase-6-traced`, stacked on `overhaul/phase-5-animations` (PR #16): every row 6.1 to 6.6 is done and pushed and the PR is open (base `overhaul/phase-5-animations`; after #16 is merged, merge `main` into this branch and switch the PR base to `main`, no rebase). Last green: the 6.6 commit (full smoke 40/40, `validate-story` pass, `check-animations` 0, `check-fonts` pass). Nothing half edited. Left: the owner's listening and phone test (list below).
- Local setup (owner's Windows PC): Node `E:\\node`, Playwright 1.63 from `E:\\Vektra\\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\\Website`; git has `core.autocrlf`.

### Resume point (2026-11-30, after 6.5) (historical)

- Branch `overhaul/phase-6-traced` (stacked on `overhaul/phase-5-animations`, PR #16). 6.1 to 6.5 done and pushed. Next: **6.6** (safety test in `validate-story.mjs`, `docs/overhaul/audio-cues.md`, 390x844 screenshots of each beat, reboot 5x check, tracker, PR). Last green: the 6.5 commit (full smoke 40/40, `validate-story` pass).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### Resume point (2026-11-30, after 6.4) (historical)

- Branch `overhaul/phase-6-traced` (stacked on `overhaul/phase-5-animations`, PR #16). 6.1 to 6.4 done and pushed. Next: **6.5** (skip after the first view in a page session; reduced-motion check), then **6.6** (safety test, `audio-cues.md`, 390x844 screenshots of each beat, reboot 5x, PR). Last green: the 6.4 commit (full smoke, `validate-story` pass).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### Resume point (2026-11-30, after 6.3) (historical)

- Branch `overhaul/phase-6-traced` (stacked on `overhaul/phase-5-animations`, PR #16). 6.1 to 6.3 done and pushed. Next: **6.4** (every failure reason through `showAftermath`, with stats from `caseFile.snapshot()`: route, evidence found / lost, hints used, time survived). Last green: the 6.3 commit (`validate-story` pass, smoke `--only=expiry` 2/2).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### Resume point (2026-11-30, after 6.2) (historical)

- Branch `overhaul/phase-6-traced` (stacked on `overhaul/phase-5-animations`, PR #16). 6.1 and 6.2 done and pushed. Next: **6.3** (cascade → hard cut with ~1.2 s of silence → aftermath panel, reboot clean). Last green: the 6.2 commit (`validate-story` pass, smoke `--only=expiry` 2/2; full smoke not run since phase 5).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### Resume point (2026-11-30, after 6.1) (historical)

- Branch `overhaul/phase-6-traced`, **stacked on `overhaul/phase-5-animations`** (PR #16, not merged; owner decision: phases 5, 6, 7, 9 as stacked PRs). When #16 is merged, merge `main` into this branch (no rebase). 6.1 is done and pushed. Next: **6.2** (input lock while the remote types: ignore the player's keys with a subtle notice, no focus trap).
- Last green: the 6.1 commit (`validate-story` all pass, smoke `--only=expiry` 2/2; full smoke not run in 6.1).
- Local setup (owner's Windows PC): Node `E:\node`, Playwright 1.63 from `E:\Vektra\node_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:\Website`; git has `core.autocrlf`.

### 6.1 the sequence as story data (done)

Re-verified first: `gameOver(trace, reason)` lives in `js/endings.js` (not `story.js` any more), its text in `story-data/endings.js`; `level01.js` and `ghost.js` call it with `'TRACE COMPLETE'` when `trace.onEnd` fires (the prompt is already woken by `abortCommand`); the phase 2 cues `traced-alert`, `system-takeover`, `session-kill`, `breach-alert`, `trace-expire` and the `intrusion`/`shutdown` scenes (bed `ambient-traced`) exist; phase 5's `fx.cascade()` exists.

- **`js/story-data/traced.js`** (`TRACED.reason`, `TRACED.nodes`): beats 1 to 5 of the plan as engine nodes (identification with a fast bar, a fictional/redacted lock-on with a documentation-range address `203.0.113.███`, the four takeover lines, the remote operator typing `echo "I can see you."` and `cat /etc/shadow` on the guest prompt with `cmd` nodes, `CONNECTION SEVERED BY REMOTE HOST.`), cues and effects included.
- **`story.js runSequence(nodes, { id, skippable, extras })`**: runs such data with its own engine on the current session and pace (a reboot aborts it), with a host that inherits the engine host (`Object.create`, getters stay lazy) plus `extras` for `run` nodes; the skip control is attached to it while it plays. `skipControl` is now a module variable (it was local to `prepareRun`).
- **`endings.js gameOver`**: `'TRACE COMPLETE'` → `traced()` (keeps the HUD at 00:00, `trace-expire`, `*** TRACE COMPLETE ***`, the sequence, then for now the old power-down line and the power panel); every other reason → `shutdown()` (the old overlay, unchanged). The old `GAME_OVER.traceExpired` data ("SIGNAL LOCATED") and its `.shutdown-sequence.trace-expired` CSS are removed.
- `tools/validate-story.mjs` validates `TRACED.nodes` against the registries and dry-runs it, checking the beat order.
- Not yet: input lock notice (6.2), cascade / hard cut / aftermath panel (6.3), shared panel + stats (6.4), skip + reduced motion (6.5), safety test + cue doc (6.6).

### 6.2 input lock and the remote typing (done)

Re-verified: at expiry `level01.js` `trace.onEnd` already calls `abortCommand()` (the pending `readCommand` resolves null) and `gameOver` calls `closePrompt()` (the prompt line is hidden and the input blurred), so the player's keys already go nowhere; the remote typing (`cmd` nodes with the guest prompt) was done in 6.1.

- **Notice:** `run` nodes in `traced.js` call `host.lockInput(true)` before the takeover and `lockInput(false)` after `CONNECTION SEVERED`. `endings.js lockInput` adds a `keydown` listener (aborted by the beat, by the first key, or by the session) that prints `[input locked // remote host has control]` (dim) and plays `cmd-fail` once. It never moves or traps focus, so Tab and screen readers keep working (the power panel dialog handles focus afterwards).
- `endings.js` gets `getSession` from `story.js`.
- Smoke `desktop: trace expiry -> game over` now waits for the takeover, presses two keys, and checks exactly one notice and the beat order on screen (`spendHints` was split out of `loseByTraceExpiry`).

### 6.3 cascade, hard cut, aftermath (done)

- `traced.js` beat 6: rain up, `gfx('slice')`, then `run → host.cascade(1800)` (phase 5 `fx.cascade`: text decays, bands pour down, the screen is left black). Beat 7: `run → host.hardCut(1200)`: `audio.stopAll()` (abrupt, on purpose), rain off, `trace.halt(true)` (removes the HUD and `#traceVignette`), `#screen` opacity 0, `body.powering-down`, then 1.2 s of black silence.
- Beat 8: after the sequence `endings.js` sets the `shutdown` scene (the low `ambient-traced` bed) and calls **`showAftermath({ label, title, status })`**, which reuses the power dialog (`#powerPanel`: label, `#powerTitle`, `#powerStatus`, `[ REBOOT SYSTEM ]` focused). TRACED text: `FSOCIETY00 // GAME OVER`, `YOU WERE / TRACED`, `THEY FOUND YOU.` (`TRACED.aftermath`). A second panel was not added: the power dialog already has the reboot flow, focus handling and styling.
- `power-ui.js resetGame` resets the panel label (a game over may have changed it); the title and status were already reset there.
- Smoke `desktop: trace expiry -> game over` checks the HUD at 00:00 / TRACE COMPLETE during the sequence and, after the panel, that the HUD and vignette are gone, `#screen` is black and the panel reads YOU WERE TRACED; the other expiry scenario checks the reboot is clean.
- Reduced motion: `cascade()` is only the cut and `wait()` collapses, so the text beats appear at once and the panel follows (6.5 re-checks this).

### 6.4 one panel for every ending, with stats (done)

- `endings.js showAftermath({ label, title, status })` is now the end of every game over: TRACE COMPLETE (after the TRACED sequence), LOCKED OUT, SESSION COMPROMISED and the developer shutdown test (after the shorter shutdown overlay and the power-down line). Headlines are data: `TRACED.aftermath` and `GAME_OVER.panels` in `story-data/endings.js` (`LOCKED OUT` / "THREE WRONG KEYS. SDB9 SEALED ITSELF.", `SESSION COMPROMISED` / "THE WATCHER CLOSED YOUR SHELL.", `default` = the old SESSION TERMINATED text). **The two new status lines are my wording, for the owner to approve.**
- **Stats** (`<dl id="powerStats">` in the power dialog): ROUTE (TRUSTED UNKNOWN / TRUSTED WATCHER / UNDECIDED), EVIDENCE READ (unlocked or decrypted records), EVIDENCE LOST (records the trace overwrote: `compromised`), HINTS USED, TIME SURVIVED (since INITIALIZE; `caseFile.snapshot()` now includes `elapsed`). Computed by the pure `aftermathStats(snapshot)` exported from `endings.js`, checked in `validate-story.mjs`. Hidden again by `resetGame` during the reboot.
- Re-verified the phase-4 interplay: the case file already turns unread evidence `compromised` as the lethal trace runs down (`caseFile.tick`), so EVIDENCE LOST counts them; no extra conversion at 00:00 was added.

### 6.5 skip after the first view, reduced motion (done)

- **Skip:** `engine.js SKIP_TARGETS` gains `'traced'`; `skip-control.js` labels it `HOLD TO SKIP SEQUENCE`. `endings.js` keeps `tracedSeen` for the page (not per run: a reboot keeps it) and runs the sequence with `skippable: 'traced'` once it has been seen to the end. A skip uses the engine's normal fast-forward: waits collapse, `sfx`/`gfx`/`flash` are dropped, text appears at once, `run` nodes still run (`cascade()` is then only the cut, `hardCut`'s silence collapses), and the panel opens. The first showing offers no skip (smoke checks both).
- **Reduced motion, a decision:** the plan asked for "the same text beats and timing of the text". The whole game collapses story pauses when motion is reduced (`pace.wait`, a README invariant), so the TRACED text now appears at once like every other story beat, in the same order, with no flicker, no cascade (a plain cut) and the same panel. Giving this one sequence its own pacing would make it the only timed part of a reduced-motion run; **owner to confirm** (changing it means using `pace.sleep` for its waits).
- New smoke scenario `reduced: trace expiry -> TRACED text and panel without the cascade` (watcher route: also checks the ROUTE stat); `desktop: decrypt, then trace expiry -> game over -> reboot` now plays a second expiry and holds the skip.

### 6.6 safety test, cue doc, verification (done)

- **Safety test** (`tools/validate-story.mjs`, traced section): `story-data/traced.js`, `endings.js` and `fx-screen.js` must not contain `geolocation`, `fetch(`, `XMLHttpRequest`, `resolvedOptions().timeZone`, `navigator.userAgent`, `RTCPeerConnection` or `new WebSocket(`; a self-test proves each pattern is caught. Every address in `TRACED` (full or partly redacted) must be in 192.0.2.x, 198.51.100.x or 203.0.113.x. (The game's only `fetch` is `level01.js` reading its own page files for `cat page/...`; it is not part of the sequence.)
- `docs/overhaul/audio-cues.md`: `traced-alert`, `system-takeover`, `session-kill` are wired; `trace-expired` now plays from `traced()`; the other cues the sequence uses are listed.
- **Screenshots** (headless, 390x844, not committed): every beat from `*** TRACE COMPLETE ***` to the panel. Text is readable and the page never scrolls sideways. Fixed on the way: `→ [ YOUR NODE ]` wrapped its last bracket, now `→ [YOUR NODE]`. Seen but **not changed** (pre-existing, not phase 6): the DEV tab and the CASE FILE button on the right edge cover the last few characters of long lines on a phone, and the docked HUD covers the top line; added to the known issues (phase 9).
- **Reboot 5 times in a row** (shortened trace window for that page only, each round skipping the sequence on its later showings): one sequence per round, no leftover HUD or vignette, one `#output`, no console errors.
- Full smoke **40/40**.

### For the owner (phone and headphones)

Nobody has heard or seen this on a real device:
- **Sound:** the `traced-alert` alarm loudness, `system-takeover`, `session-kill`, and the hard cut: all sound stops at once, then about 1.2 s of silence before the panel. Does the silence read as intended or as a bug?
- **Pace:** the whole sequence takes about 25 to 30 s. Too long? (From the second time in a page it can be held to skip.)
- **Text:** the remote operator typing `echo "I can see you."` and `cat /etc/shadow` on your prompt; the new status lines `THREE WRONG KEYS. SDB9 SEALED ITSELF.` and `THE WATCHER CLOSED YOUR SHELL.` (my wording); `THEY FOUND YOU.` on the panel.
- **Decide:** with reduced motion the sequence text appears at once (like the rest of the game in that mode), no cascade. OK, or should this one sequence keep its pauses?
