# Phase 5 — Animation rework & mobile performance budget

Read [`README.md`](README.md) first.

- **Branch:** `overhaul/phase-5-animations`
- **Depends on:** phase 1 merged (rain module, merged reduced-motion block, session model). Phase 3 recommended (stable effect call sites); phase 4 helps for the board reveal
- **Blocks:** phase 6 (the TRACED sequence is built from these effects)
- **Review items covered:** 21 (stacked composited layers on mobile), the animation parts of plan 1 not already done in phase 1 (item 18 was fixed there)
- **Plan section:** 3 (Animation rework)
- **Touches:** `styles.css`, the effect helpers (`gfx`, `flash`, `blackout`, `staticBurst`, `corrupt`, logo, rain), `js/rain.js`, `js/trace.js` hooks, `index.html` (overlay elements), the case board CSS for the reveal

## Goal

Cinematic but cheap: every effect uses only compositor properties, the game stays smooth on a low-end phone, and the visuals react to the game state (trace time, trust choice, game over). Nothing looks like a default `linear` CSS animation.

## Principles (non-negotiable)

1. **GPU-only:** animate `transform` and `opacity` (and `filter` only on small elements, sparingly). No animating `top`, `left`, `width`, `height`, `margin`, `background-position`, or large `box-shadow`/`text-shadow` values.
2. **Cinematic pacing:** intentional easing (`cubic-bezier(...)`, `steps()` for digital stutter), anticipation and settle; vary durations.
3. **Reactive:** state drives the look (trace seconds left, trust choice, game over), through CSS custom properties or a `data-*` attribute on `<body>`, not by rewriting styles every frame.
4. **Budgeted:** a hard cap on simultaneous expensive effects (see "Performance budget").
5. **Accessible:** every animation is covered by the single `prefers-reduced-motion` block (from phase 1) and by `body.quiet-motion`. Flashing: **no more than 3 flashes per second** anywhere (WCAG 2.3.1); the strobe/invert/flash effects must be checked against that and have a reduced alternative (a single soft fade).

## Current state (baseline `8ea680b`)

- Effects are JS helpers in `story.js` that toggle classes with a timeout: `gfx(name)` (names: `rgb`, `slice`, `roll`, `invert`, `zoom`, durations in `FX_MS`), `flash()`, `glitch()`, `blackout()`, `staticBurst()` (a fixed `#noise` overlay whose background-position is animated, with `mix-blend-mode: screen`), `corrupt()`, `glitchHello()`, the logo (noise → lock → scan → jitter), `wipe()`/`decay()`.
- CSS: ~2100 lines in `styles.css`, 20+ infinite keyframe animations with `text-shadow`/`box-shadow`, three `backdrop-filter: blur()` overlays, scanlines (repeating gradient), vignette, the rain canvas, the noise overlay.
- `shutdown-scan` was converted to `transform` in phase 1; the rest of the shutdown sequence still needs the plan's redesign.
- Trace HUD (`trace.js`, `#hud` with classes `center`, `corner`, `hot`, `expired`, `dead`) is a static counter that blinks when hot.

## Specific changes (from the plan)

| Animation | Current | Proposed |
|---|---|---|
| **Boot sequence** | Plain text appear | Staggered reveal with a **CRT warm-up flicker** and a scanline-intensity pulse. Implement the pulse as an opacity animation of a single scanline overlay element, not a repaint of gradients |
| **Glitch effects** | Text character swaps | `clip-path` slicing + `hue-rotate` + horizontal offset jitter, like **VHS tracking errors**. Keep the five names (`rgb`, `slice`, `roll`, `invert`, `zoom`) as the API; improve what each does. Each stays visually distinct |
| **Screen transitions** | Instant or basic fade | A brief **screen tear** (clip-path wipe) plus a static burst, used for scene changes (boot → story → puzzle) |
| **Ghost appearance** | Fade in | **Interference pattern → resolve**: opacity oscillation + horizontal shift that settles. Applies to `<unknown>`/`<watcher>` first appearances |
| **Shutdown sequence** | (`top` fixed in phase 1) | `translateY` scan + **RGB channel split via `text-shadow`** on the title. Keep it readable |
| **Trace HUD** | Static counter | **Pulsing glow** that intensifies as time drops, and a **screen-edge vignette that turns red** as time runs out. Drive it with a `data-trace="calm|warn|critical|expired"` attribute (or `--trace-danger: 0..1` custom property) set once per tick from the trace's `onTick`; the vignette is one fixed element whose opacity/scale is transitioned |
| **Digital rain** | Fixed interval (rAF since phase 1) | Speed and density **respond to game state**: faster during the trace, calmer in the story, stopped on game over. Use the rain module's `setIntensity()` |
| **Evidence board** | Slide in | **Glitch-in** with **staggered node reveals** (use a `--i` index custom property and `animation-delay`); the board is a dialog since phase 4 (if phase 4 is not merged, do this against the current markup and note it) |
| **Trust choice** | Basic button appear | Cards **slide up from the bottom** with slow, dramatic timing, staggered, then settle; selection pulses the chosen card and fades the other |
| **Game over** | Basic text | A **full-screen corruption cascade → hard cut to black → aftermath** panel. This phase builds the reusable cascade effect (`cascade()`), phase 6 composes the sequence |

## Performance budget (review item 21)

The game currently stacks, at once: full-screen canvas rain, repeating-gradient scanlines, an animated-background noise overlay with `mix-blend-mode: screen`, three `backdrop-filter: blur()` overlays and 20+ infinite keyframes with shadows. Low-end phones will drop below 30 fps.

- [x] **Measure first.** Add `tools/perf.mjs` (Playwright + Chromium tracing or `performance.measure`/`requestAnimationFrame` frame-time sampling) that plays the first 60 seconds and the puzzle under **CPU throttling 4×** (`CDP: Emulation.setCPUThrottlingRate`) at 390×844 and reports p50/p95 frame time and dropped frames. Record the baseline numbers in the implementation notes **before** changing anything, and the numbers after.
- [x] Budget: at most **2 full-screen composited effects** at once (e.g. rain + one overlay). Scanlines + vignette become a single static pre-rendered layer (one element with both gradients, never animated).
- [x] Convert the noise overlay to a **pre-rendered noise texture moved with `transform: translate3d`** on an oversized element (not `background-position`), and avoid `mix-blend-mode` (use plain opacity). Pause it when not visible.
- [x] Replace infinite `text-shadow`/`box-shadow` animations with a fixed shadow plus an animated **opacity** of a duplicate pseudo-element, or remove the loop.
- [x] `backdrop-filter`: at most one visible at a time; drop it on low-power devices.
- [x] **Adaptive quality:** a tiny runtime monitor (`js/perf.js`): sample frame times with rAF for the first seconds and every few seconds after; if the average exceeds ~28 ms for a sustained period, set `body.perf-lite`, which turns off the noise overlay, backdrop blurs, rain density (halve) and the heaviest glows. Also start in `perf-lite` when `navigator.hardwareConcurrency <= 4`, `navigator.deviceMemory <= 4` (when available) or `matchMedia('(pointer: coarse)')` combined with a small viewport; allow a localhost override query (`?perf=full|lite`). Never reduce below what is needed to read the text.
- [x] Offscreen/hidden effects are paused (`document.hidden`, elements not displayed).
- [x] `will-change` only on elements that animate right now; remove it afterwards.

## Tasks

- [x] Baseline perf numbers and the perf tool
- [x] Rework `gfx`/`flash`/`glitch`/`blackout`/`staticBurst`/`corrupt` visuals per the table, keeping their function names and signatures (call sites in story data stay valid)
- [x] Boot CRT warm-up + scanline pulse; screen tear transition; ghost interference; shutdown RGB split
- [x] Trace HUD reactivity: `data-trace` states, glow, red vignette, rain intensity hook, tie into `onTick`
- [x] Trust choice cards animation; board reveal; `cascade()` effect for game over
- [x] Performance budget work and `perf-lite` mode
- [x] Flash-rate review (≤ 3/s) and reduced-motion alternatives for every new animation (extend the single reduced-motion block)
- [x] Remove now-unused keyframes/classes (grep before deleting)

### Skip control rework (added 2026-10-13)

- [x] Visual rework of the lower-right skip control: label `HOLD TO SKIP`, hold progress shown as a bar that grows with `transform: scaleX` (animate only `transform`/`opacity`, so no conic gradients or `stroke-dashoffset`), a calm idle state **without lowering the text opacity**, minimum 104 x 44 px touch target, font at least 11px. Prefer placing it above the prompt/keyboard on phones so it never covers text. The 3 s hold stays. The skip logic itself is phase 3.
- [x] Trace HUD (5.4): also stop it overlapping the ghost panel label on phones; add the "TRACE PENDING" and "TRACE CLOSED" looks that phase 3.5 sets up.

## Out of scope

The TRACED sequence content (phase 6), audio (phase 2), dev panel animation previews (phase 7; but keep effect names stable so it can preview them).

## Verification

- [x] `node tools/smoke.mjs` passes (desktop, 390 px, reduced motion).
- [x] `node tools/perf.mjs`: after numbers are **better or equal** to baseline at 4× CPU throttle; target p95 frame time ≤ 33 ms on the puzzle screen in `perf-lite`.
- [x] Screenshots/video frames of each effect at 390×844 and 1280×800 (headless screenshots at several animation times; attach to the PR).
- [x] With reduced motion: no transforms/flicker; the info still appears.
- [x] `grep` shows no animated `top/left/width/height/background-position` in `styles.css` (a simple lint in `tools/check-animations.mjs`, added in 5.1).
- [ ] The owner checks the **feel** on a real phone (cannot be judged headless); list the specific effects to review in the PR.

## Done when

All table rows are implemented with compositor-only properties, performance numbers are better than the baseline and recorded, `perf-lite` works, and reduced-motion is honored everywhere.

## Carried over from the phase 1 review

- [x] Phase 1 left **41 of 73 `@keyframes`** animating `filter`, `box-shadow`, `text-shadow`, `clip-path`, `letter-spacing`, colors, `background-position` or `top`, and one transition animating `top`/`left`/`font-size` (only `shutdown-scan` was converted). Convert them to `transform`/`opacity` (or replace with layered pseudo-elements) as part of this phase; count the offenders with a script before and after.


## Checkpoint log

Commit and push after **every row** (see "Checkpoints" in the master README). Update the row (status `todo` / `in progress` / `done` / `wip` / `skipped`, short commit hash, one line of notes) in the same push. Add rows if you split a step. A Claude resuming this phase continues at the first row that is not `done`.

| Step | Status | Commit | Notes |
|---|---|---|---|
| 5.1 Baseline perf numbers + tools/perf.mjs | done | 25ea115 | `tools/perf.mjs` + `tools/check-animations.mjs` (74 offenders); baseline below |
| 5.2 Rework gfx / flash / glitch / blackout / staticBurst / corrupt | done | 679d99e | transform/opacity only; `#fx` overlay for flash + slice tear; noise moved with translate3d, no blend mode; lint 74 → 65; smoke 38/38 |
| 5.3 Boot CRT warm-up, screen tear, ghost interference, shutdown RGB split | done | e77acf7 | `validate-story.mjs` fixed for Windows in bce2c73; lint 65 → 58; smoke 38/38 |
| 5.4 Trace HUD reactivity (data-trace, vignette, rain intensity) | done | 32499ac | data-trace looks, pulsing glow, red vignette, rain speed, transform-only dock, phone overlap fixed; lint 58 → 53; smoke 38/38 |
| 5.5 Trust-choice cards, board reveal, cascade() | done | 46d649c | cards rise staggered, pick pulses / rest fade; board glitch-in; `fx.cascade()` built (not wired: phase 6); smoke 38/38 |
| 5.6 Performance budget + perf-lite mode | done | f0e38e3 | `js/perf.js` + `body.perf-lite`; rain idle at opacity 0; `:has` vignette replaced (it cost 4x style work); puzzle style+layout 12 → 10 ms/s; smoke 39/39 |
| 5.7 Reduced-motion + flash-rate review + cleanup | done | 1f3acdb | `check-animations.mjs` 0 offenders (was 74); intrusion flicker fixed; no unused keyframes; smoke 39/39 |
| 5.8 Skip control rework (HOLD TO SKIP, scaleX progress bar, placement) | done | b0e6d8b | added 2026-11-30 (the task had no row); label, 44 px target, phones keep the bottom strip free; smoke 39/39 |

## Implementation notes

_(Keep a **Resume point** block first. It is advisory and goes stale, so write it at the **start of every session** after re-deriving the state from the code, and again if you stop early: branch + head commit, `last green commit`, step in progress, anything broken or half-edited, failing tests, next command. Mark the previous block `(historical)`. Then append here: baseline vs after frame times, what was removed, what the owner must eyeball)_

### Resume point (2026-11-30, phase 5 finished)

- Branch `overhaul/phase-5-animations`: every row 5.1 to 5.8 is done and pushed, the pull request is open (see the tracker in the master README). Last green commit: `b0e6d8b` + this docs commit (smoke 39/39; `check-animations` 0; `check-fonts`, `validate-story` pass). Nothing is half edited. What is left is the owner's phone test (list in "For the owner" below) and the review-only pass.
- Local setup (owner's Windows PC): Node `E:
ode`, Playwright 1.63 from `E:Vektra
ode_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:Website`; git has `core.autocrlf` (keep CRLF in the working copy).

### Resume point (2026-11-30, after 5.7) (historical)

- Branch `overhaul/phase-5-animations`; 5.1 to 5.7 are done and pushed. Next: **5.8** skip control rework (HOLD TO SKIP label, `scaleX` progress bar, calm idle without lowering text opacity, ≥ 104x44 px, above the prompt on phones; logic in `js/skip-control.js` stays), then final perf numbers, tracker row and the PR. Last green commit: the 5.7 commit (smoke 39/39; `check-animations`, `check-fonts`, `validate-story` pass).
- Local setup (owner's Windows PC): Node `E:
ode`, Playwright 1.63 from `E:Vektra
ode_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:Website`; git has `core.autocrlf` (keep CRLF in the working copy).

### Resume point (2026-11-30, after 5.6) (historical)

- Branch `overhaul/phase-5-animations`; 5.1 to 5.6 are done and pushed. Next: **5.7** (convert the 36 remaining keyframe offenders and 17 hover/focus transitions listed by `node tools/check-animations.mjs`; flash-rate review (`intrusion-hit` is a 180 ms steps(2) infinite red flicker); reduced-motion check of every new animation; delete unused keyframes like `blink` after a grep), then the skip control rework (added row 5.8), then final perf numbers and the PR. Last green commit: the 5.6 commit (smoke 39/39).
- Local setup (owner's Windows PC): Node `E:
ode`, Playwright 1.63 from `E:Vektra
ode_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:Website`; git has `core.autocrlf` (keep CRLF in the working copy).

### Resume point (2026-11-30, after 5.5) (historical)

- Branch `overhaul/phase-5-animations`; 5.1 to 5.5 are done and pushed. Next: **5.6** (performance budget + `js/perf.js` adaptive `body.perf-lite`, `?perf=full|lite` on localhost, scanlines + vignette layer rules, backdrop-filter at most one, `will-change` hygiene, pause hidden effects) and then **5.7** (reduced-motion and flash-rate review, convert the remaining lint offenders, remove unused keyframes such as `blink`, skip control rework). Last green commit: the 5.5 commit.
- Local setup (owner's Windows PC): Node `E:
ode`, Playwright 1.63 from `E:Vektra
ode_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:Website`; git has `core.autocrlf` (keep CRLF in the working copy).

### Resume point (2026-11-30, after 5.4) (historical)

- Branch `overhaul/phase-5-animations`; 5.1 to 5.4 are done and pushed. Next: **5.5** (trust-choice cards slide up and settle, chosen card pulses / other fades; evidence board glitch-in with staggered `--i` node reveals; reusable `cascade()` effect for phase 6). Last green commit: the 5.4 commit (smoke 38/38, `audio-lint --only=trace` ok, `validate-story` ok).
- Local setup (owner's Windows PC): Node `E:
ode`, Playwright 1.63 from `E:Vektra
ode_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:Website`; git has `core.autocrlf` (keep CRLF in the working copy).

### Resume point (2026-11-30, after 5.3) (historical)

- Branch `overhaul/phase-5-animations`; 5.1 to 5.3 are done and pushed. Next: **5.4** (trace HUD reactivity: `data-trace` states, glow, red vignette, rain intensity, `onTick`; HUD must not overlap the ghost panel label on phones; TRACE PENDING / TRACE CLOSED looks; the `#hud` transition of `top`/`left`/`font-size` is a lint offender). Last green commit: the 5.3 commit (smoke 38/38, `--jobs=8`, owner's PC; `validate-story` and `check-fonts` pass).
- Local setup (owner's Windows PC): Node `E:
ode`, Playwright 1.63 from `E:Vektra
ode_modules` via `PLAYWRIGHT_MODULE_PATH`; repo at `E:Website`; git has `core.autocrlf` (keep CRLF in the working copy).

### Resume point (2026-11-30, after 5.2) (historical)

- Branch `overhaul/phase-5-animations`; 5.1 and 5.2 are done and pushed. Next: **5.3** (boot CRT warm-up + scanline pulse, screen tear transition, ghost interference, shutdown RGB split). Last green commit: the 5.2 commit (smoke 38/38, `--jobs=8`, owner's PC).
- `node tools/validate-story.mjs` fails on Windows with `ERR_UNSUPPORTED_ESM_URL_SCHEME` (it imports an absolute `E:...` path instead of a `file://` URL); it fails the same way on `9a682ae`, so it is a tool bug on Windows, not a game regression. Not fixed (unverified whether it passes in the Linux container; it did per earlier phases).
- Local setup (owner's Windows PC): Node `E:
ode`, Playwright 1.63 from `E:Vektra
ode_modules` via `PLAYWRIGHT_MODULE_PATH`; the repo now lives at `E:Website`. Git there has `core.autocrlf`: edit with tools that keep CRLF in the working copy.

### Resume point (2026-11-30, after 5.1) (historical)

- Branch `overhaul/phase-5-animations`; 5.1 is done and pushed. Next: **5.2** (rework `gfx` / `flash` / `glitch` / `blackout` / `staticBurst` / `corrupt` in `js/fx-screen.js` and their keyframes in `styles.css`, keep names and signatures).
- Smoke not run in 5.1 (tools and docs only, no game code changed). Last green commit: unknown on this branch (phase 4b merge `4f6d0de` was green per its PR).
- Local setup used (owner's Windows PC, not the cloud container): Node `E:
ode`, Playwright 1.63 from `E:Vektra
ode_modules` via `PLAYWRIGHT_MODULE_PATH`.

### 5.1 baseline (before any phase 5 change, commit `9a682ae` + tools)

`node tools/perf.mjs --runs=3`: 390x844, DPR 2, CPU 4x throttle, headless Chromium (Playwright 1.63), owner's Windows PC.

| scene | fps | p50 ms | p95 ms | max ms | dropped | busy % | style+layout ms/s |
|---|---|---|---|---|---|---|---|
| boot, first 60 s (3 runs) | 60 | 16.7 | 16.7 | 16.8 / 33.4 / 16.8 | 0 / 2 / 0 | 7.7 / 7.8 / 7.3 | 7.2 / 6.8 / 6.4 |
| puzzle idle 20 s (3 runs) | 60 | 16.7 | 16.7–16.8 | 16.8 | 0 | 12.8 / 11.6 / 11.7 | 12.5 / 11.9 / 11.6 |

Reading: headless frame times are flat (raster and compositing run outside the throttled main thread), so the frame columns cannot show the repaint cost of shadow/filter animations; **busy %** and **style+layout** are the comparison numbers for the "after" run. The puzzle screen idles at ~12 % main-thread load and ~12 ms/s of style recalc + layout with nothing happening on screen: that is the infinite keyframe loops (glows, blink) plus the trace tick. Real-phone frame drops can only be judged by the owner.
`node tools/check-animations.mjs`: 74 animated properties other than transform/opacity.

### 5.2 screen effects (done)

All in `js/fx-screen.js` (names and signatures unchanged, so story data and the dev panel still call them the same way) and `styles.css`:

- `gfx('rgb')`: the pink/cyan channel split is a text-shadow **set** by `.g-rgb`; only a translate/skew twitch animates.
- `gfx('slice')`: VHS tracking error. The screen jerks sideways with `steps(1)`, and new tear bands (`#fx.slice`: one static repeating gradient on an element 200 % tall) jump vertically with `transform`. Replaces the `clip-path` animation (which hid most of the screen).
- `gfx('roll')`: translateY drop plus an opacity dip instead of a brightness filter.
- `gfx('invert')`: a hue-rotated, high-contrast negative **set** by the class (no flashing to white) plus a skew stutter in steps.
- `gfx('zoom')`: scale punch plus opacity instead of blur/brightness.
- `glitch()`: magenta/cyan text-shadow set by `.glitch`, transform jitter animated.
- `flash()`: no longer filters/recolors `#screen`; a white `#fx.flash` overlay fades from 0.85 to 0 in 180 ms (one flash per call).
- `staticBurst()`: `#noise` is an oversized (`inset: -96px`) pre-rendered tile moved with `translate3d` in steps; `mix-blend-mode: screen` removed (plain opacity 0.3), `visibility: hidden` when off.
- `blackout()` (inline opacity switch) and `corrupt()` (text scramble, no CSS animation) were already compositor-safe and are unchanged.
- Remaining lint offenders: 65 (boot/power-on, logo, glows, shutdown, HUD and others: steps 5.3 to 5.7).
- Screenshots of every effect at t=0 and t=0.3 of its animation, 390x844 and 1280x800, were checked headless (not committed). **Owner to check the feel on a phone:** the slice tear bands, the invert color, and whether the white flash is too strong.

### 5.3 boot, scene change, voices, shutdown (done)

Re-verified first: the code already had a CRT warm-up (`.screen.boot-entry`, `console-entry`), a CRT-off (`crt-off` + `crt-beam`) and an animated shutdown panel, all using `filter`, `clip-path` or `backdrop-filter`; the scene changes in `story-data/intro.js` are the two `blackout()` nodes (boot → story, transmission → guest session). There is no transition node between the story and the Level 01 shell (the last lines just continue into the prompt), so none was added (that would be a story change).

- **Boot CRT warm-up:** `console-entry` and `power-on` are transform/opacity (scaleY open, overshoot, two opacity flickers). **Scanline pulse:** `.screen.boot-entry::after` is one static scanline layer whose opacity pulses for 1.05 s. "Staggered reveal" already exists (the boot types line by line).
- **Screen tear:** `blackout()` first plays a 260 ms tear (`.screen.tearing`: skew/translate in steps, fading out) with the `#fx.slice` bands and `#noise`, then cuts to black as before. Not while skipping or with reduced motion.
- **Voice interference:** the first `say` line of each voice in a run gets `.voice-arrive` (1.1 s: opacity dips and a horizontal shift that settles; under 3 dips per second). The floating "hello" line of `<unknown>` is excluded (it has its own effect), so in practice this shows on `<watcher>`, `<???>` and `<Mr. Robot>`, and on `<unknown>` only when a route starts without the hello.
- **Shutdown:** the title has a static red/cyan channel split (2 px, readable); `shutdown-word-in` (scaleY + jitter + opacity instead of clip-path + blur), `shutdown-frame` (scaleY instead of clip-path), `shutdown-arrive` (opacity only; the 4 px backdrop blur is gone), `crt-off` (no brightness filter; the white line is the `crt-beam` overlay).
- `tools/validate-story.mjs` now runs on Windows (dynamic imports through `pathToFileURL`).
- **Owner to check on a phone:** the boot warm-up flicker, the tear at the two scene changes, the watcher's first line, the shutdown title split (readable?).

### 5.4 trace HUD reactivity (done)

- `trace.js` sets `#hud[data-trace]` to `calm` (over 120 s), `warn` (120 s or less), `critical` (under 60 s), `pending` (TRACE PENDING), `held` (frozen or halted), `closed` (TRACE CLOSED) or `expired`; the attribute is only written when it changes. Thresholds match `trace-sound.js`.
- **Glow:** `#hud::after` carries a fixed red shadow; only its opacity pulses (2.4 s when `warn`, 1 s when `critical`). The old `#hud.hot` opacity blink is gone (the `hot` class is still toggled, nothing styles it now).
- **Vignette:** (changed in 5.6: now `#traceVignette`, an element `trace.js` creates and removes with the HUD, with the same `data-trace`; the `:has()` version made every HUD tick restyle the page) one fixed radial-gradient layer whose opacity follows the state (0.35 warn, 0.7 critical with a slow 2 s pulse, 1 expired) with a 1.2 s transition. Because it keys off the HUD, removing the HUD (reboot, dev jump, abort) also removes the vignette. Browsers without `:has` simply show no vignette.
- **TRACE PENDING** is amber (`#ffb347`, 11.4:1) with a dashed border; TRACE HELD dashed; TRACE CLOSED keeps the existing green `.dead` look.
- **Dock:** the centre → corner move was a `top/left/font-size` transition (a lint offender). Now the class switches at once and `dock()` plays a 1 s transform-only FLIP animation (Web Animations API); none with reduced motion. The 2-line centre layout snaps to the 1-line corner layout at the start of the flight (owner: check if that reads well).
- **Expired** pulse: scale + opacity instead of a brightness filter.
- **Rain:** `story.js` `createTrace` speeds the rain up with the trace (1.3x while it runs, 1.8x at 120 s or less, 2.4x under 60 s; through `rain.setIntensity`). Game over already stops the rain; every session abort resets it to 1x.
- **Phone overlap:** on phones the ghost panel now starts 52 px lower so the docked HUD (8 to 40 px from the top, measured) no longer covers its label.
- Checked with headless screenshots of every look at 390x844 and 1280x800 (not committed). **Owner to check on a phone:** the vignette strength, the critical glow speed, the dock flight, the rain speed-up.

### 5.5 trust cards, board reveal, cascade() (done)

- **Trust cards** (and the `./ghost.sh` prompt, same builder `choices.js renderChoices`): each `.choice` rises 32 px from below and settles (760 ms, overshoot), staggered 180 ms by `--i` (set by `renderChoices`). On `lock()` the picked card pulses (scale 1.06 → settle) and the others fade to 0.4 (opacity transition; their rise animation is dropped so the fade can show).
- **Board reveal:** re-verified, phase 4 already staggered every entry with `--i` (opacity only). Now the panel jitters in (`case-glitch-in`, 420 ms) and each entry flickers in with a small sideways shift in `steps(3)`, starting 120 ms after the panel. Map nodes keep their centring `translate(-50%, -50%)` inside their own keyframes. Off with reduced motion and quiet-motion.
- **`fx.cascade(ms = 1600)`** in `fx-screen.js`: the text is scrambled faster and harder (intensity 0.1 → 0.7, a round every ~80 ms), `.screen.cascading` slips and skews harder, red/green corrupted bands (`#fx.cascade`) pour down a full screen height, `#noise` is on; then a hard cut (`#screen` opacity 0, left black for the caller's aftermath panel) and the text is restored. Reduced motion or skipping: only the cut. **Not wired into the game yet**: phase 6 composes the TRACED sequence with it (it is on the `fx` object in `story.js`). Checked in a headless page (screenshot at 1 s, opacity 0 afterwards).
- Lint: still 53 (the new keyframes are all transform/opacity).
- **Owner to check on a phone:** the card rise timing (too slow?), the pick pulse, the board glitch-in.

### 5.6 performance budget and perf-lite (done)

**Budget, re-verified against the code** (the plan's list was from `8ea680b`): full-screen layers are the rain canvas, the static scanline layer (`body::after`, never animated), the trace vignette (only while a trace is shown) and, for a few hundred ms at a time, `#noise` / `#fx`. There is **one** `backdrop-filter` left (the localhost-only dev overlay) and one `mix-blend-mode` (the `unlock elliot` easter-egg image). No `will-change` anywhere. Hidden effects: `#noise`/`#fx` are `visibility: hidden` and not animating when off; the rain already paused when the tab is hidden and now also when its opacity is 0. The plan's "scanlines + vignette as one static layer" was not done: the CRT vignette it meant does not exist any more, and the trace vignette must animate its opacity, so merging it with the static scanlines would repaint them.

**`js/perf.js`** (`startPerfMonitor`, called once from `story.js`): starts in `body.perf-lite` when `hardwareConcurrency <= 4`, `deviceMemory <= 4` or a coarse pointer with a short side under 500 px (so most phones; that is the plan's rule, owner to confirm); otherwise samples rAF frame times for 2 s, then every ~10 s, and switches to lite after two consecutive windows averaging over 28 ms (one stall is clamped to 250 ms so a tab switch cannot decide alone). One-way. `?perf=full|lite` forces it, only where `isLocalDevelopment()` is true. **perf-lite** hides `#noise` and the scanlines, stops the vignette pulse, drops the text glow, the dev overlay blur and the Elliot blend, and the rain draws every other column. Tests: `tools/perf.mjs` self-checks `looksWeak`/`sustainedSlow` at startup; smoke scenario `?perf=lite|full`.

**A regression found and fixed on the way:** the first 5.6 measurement showed the idle puzzle screen *worse* than the baseline (style+layout 14 ms/s full, 16 lite). A diagnostic against the baseline build showed the same number of style recalcs (~10/s, tied to the HUD) but about 4x the work per recalc. Causes: the 5.4 `body:has(#hud[data-trace])` vignette rules (every HUD tick re-checked styles from `body` down) and the first perf-lite rules (`body.perf-lite *`, `.screen *`, matched against every element on every recalc). Now the vignette is `#traceVignette` (created/removed by `trace.js` and by the two places that remove `#hud`), and the lite rules name their targets.

**Numbers after 5.6** (`node tools/perf.mjs --runs=2`, same setup as the baseline):

| scene | baseline busy % | baseline style+layout | 5.6 full busy % | 5.6 full style+layout | 5.6 lite busy % | 5.6 lite style+layout |
|---|---|---|---|---|---|---|
| boot, first 60 s | 7.3–7.8 | 6.4–7.2 | 6.5 / 6.5 | 7.0 / 6.9 | 6.6 / 6.3 | 7.2 / 6.8 |
| puzzle idle 20 s | 11.6–12.8 | 11.6–12.5 | 12.0 / 12.2 | 10.1 / 10.6 | 11.6 / 11.6 | 10.4 / 10.3 |

Frame times stay at p50 = p95 = 16.7 ms everywhere (headless). What is left on the puzzle screen: ~12 ms/s of script (the rain canvas draw and the trace/case-file ticks) and ~10 layouts/s tied to the HUD that were already there before phase 5. `logo-sweep` (an infinite `top` animation on the logo) is converted in 5.7.

### 5.7 compositor-only everywhere, flash rate, reduced motion (done)

- `node tools/check-animations.mjs`: **0 offenders** (74 at the start of the phase, 53 before this step). The 36 keyframes left were converted the same way throughout: a filter/blur/brightness step is dropped (the transform/opacity part stays), a glowing loop keeps its strongest shadow as a **static** value and pulses opacity instead (`ghost-title`, `ghosted-glow`, `secure-beacon`, `reboot-pulse`, `shutdown-line`, `restore-log`, `pending-record-pulse`, `signal-pulse`), `clip-path` reveals became `scaleY` (`breach-in`, `panel-restore`), `letter-spacing` became `scaleX` (`launch-signal-lock`, `restore-title`), `color` + glow became a scale pop (`launch-lock`), `background-position-y` became a 100 px taller striped layer moved with `translateY` (`power-scan`, the panel clips it), `top` became a full-height layer with the line painted at its top (`logo-sweep`), the `translate` property became `transform` keeping the trigger's `translateY(-50%)` (`case-trigger-reveal`). Hover/focus colour transitions (skip control, ghost steps, case trigger, dev trigger and actions, reboot button, launch `filter`) were removed or cut down to transform/opacity: those colour changes are now instant.
- **Flash rate (WCAG 2.3.1, ≤ 3 per second):** `.screen.intrusion` used to flicker a red drop-shadow on the whole screen every 90 ms (~11 per second); now the red offset is static and only a small sideways jitter runs. Checked the rest: `flash()` is one 180 ms fade per call and no story beat calls it twice within a second; `restore-log` and `pending-record-pulse` dip opacity under 2 times a second on small text; the HUD glow pulses at most once a second; `cascade()` and `voice-arrive` have under 3 opacity dips per second; `gfx('invert')` no longer flashes to white.
- **Reduced motion:** every new animation of this phase is either skipped in JS when motion is reduced (`gfx`, `flash`, `staticBurst`, the tear in `blackout`, `cascade`, `voice-arrive`, the HUD `dock` flight) or collapsed by the single reduced-motion block / `body.quiet-motion` rule (cards, board, glow, vignette, warm-up). Smoke runs its reduced-motion scenarios green.
- **Unused keyframes:** none left (every `@keyframes` is referenced; `blink` is still used by the cursor).
- Checked visually: the power panel after the conversion (dev route `shutdown`, 390 px).

### 5.8 skip control (done)

Re-verified first: the hold bar was already a `transform: scaleX` bar, the idle look already at full text opacity (the dim green is 5.03:1) and the width already 104 px. Changed: the label is `HOLD TO SKIP BOOT` / `HOLD TO SKIP INTRO` (the segment word stays because the tests and players need to know what is skipped), the control is at least 44 px tall, the bar is 3 px. **Placement:** instead of moving the control above the prompt (there is no prompt during the boot and intro, the only time it shows), `skip-control.js` sets `body.skip-visible` while it is shown and on phones `.screen` keeps a 60 px strip free at the bottom; the story scrolls to the newest line, so that line now ends above the control (measured at 390x844: last line bottom 763 px, control top 788 px). The 3 s hold and the skip logic are unchanged.

### Final numbers (after 5.8, `node tools/perf.mjs`, same setup as the baseline)

| scene | baseline busy % | baseline style+layout ms/s | after, full (3 runs) busy % | after, full style+layout | after, lite (2 runs) busy % | after, lite style+layout |
|---|---|---|---|---|---|---|
| boot, first 60 s | 7.7 / 7.8 / 7.3 | 7.2 / 6.8 / 6.4 | 6.8 / 6.3 / 6.4 | 7.0 / 6.4 / 6.5 | 6.1 / 6.5 | 6.2 / 6.5 |
| puzzle idle 20 s | 12.8 / 11.6 / 11.7 | 12.5 / 11.9 / 11.6 | 11.9 / 11.7 / 12.1 | 10.2 / 10.2 / 10.5 | 11.4 / 11.5 | 10.2 / 10.1 |

Better or equal everywhere (boot busy -15 %, puzzle style+layout -14 %). Frame times p50 16.7 ms, p95 ≤ 16.8 ms in every run (target: p95 ≤ 33 ms in perf-lite); dropped frames 0 in the final runs. Headless numbers: raster and compositing are not throttled, so they cannot show what the removed shadow/filter animations cost the GPU on a phone. That part needs the owner's phone.

### For the owner (phone test of the preview)

Feel can only be judged on a real phone: the slice tear bands and the invert colour (`gfx`), the white `flash()` strength, the boot CRT warm-up flicker, the tear at the two scene changes, the watcher's first line (interference), the shutdown title's colour split (readable?), the trace vignette strength and glow speed, the HUD's flight to the corner (its 2-line → 1-line snap at the start), the rain speeding up, the trust cards' rise timing and pick pulse, the board glitch-in, the skip control (label, size, no text under it). Decide: should phones start in `perf-lite` (the plan's rule, current behaviour) or in full quality? On a phone, `?perf=full` does not work (localhost only).

### Skipped or changed (with reason)

- No scene transition between the story and the Level 01 shell (there is no such beat in the story data; adding one would change the story).
- "Scanlines + vignette as one static layer": the CRT vignette no longer exists and the trace vignette must animate opacity, so they stay two layers (perf-lite hides the scanlines).
- `cascade()` is built but not called: phase 6 composes the TRACED sequence with it.
- Hover/focus colour transitions are now instant (rule: transform/opacity only).
