# Dev tools

Development-only scripts. They are **not deployed**: Wrangler publishes only `sites/*/public`.
Run everything from the repository root.

**On GitHub** (since 2026-12-06), `.github/workflows/checks.yml` runs them on every pull request, in three
jobs: *Syntax, story data, CSS rules* (`node --check` on every script, `validate-story.mjs`,
`check-fonts.sh` and `--main`, `check-animations.mjs`), *Main site* (`main-site.mjs`, screenshots kept as a
run artifact for 7 days) and *fsociety00* (`a11y.mjs`, `smoke.mjs --jobs=4`). Playwright and axe-core are
installed in the runner's temp folder at the versions used locally (`PLAYWRIGHT_VERSION`,
`AXE_CORE_VERSION` in the workflow). The workflow only reads the repository and never deploys. Not in CI:
`audio-lint.mjs`, `perf.mjs`, `transcript.mjs` (need judging), `langs.mjs` (needs the owner's private
repositories), `make-og.mjs` (writes a file), and `check-animations.mjs` on the main site (it transitions
colors on hover, which the game's rule does not cover). First run (PR #28, 2026-12-06): all green, about 8 minutes in
total, almost all of it the smoke test.

## `smoke.mjs` — end-to-end smoke test for the fsociety00 game

```sh
node tools/smoke.mjs                 # every scenario
node tools/smoke.mjs --only=victory  # scenarios whose name contains "victory"
node tools/smoke.mjs --list          # print scenario names
node tools/smoke.mjs --serial        # run one scenario at a time (easier to read logs)
node tools/smoke.mjs --jobs=8        # at most 8 scenarios at once (default 14; all 27 at once exhausted the audio device)
node tools/smoke.mjs --viewport=360x740  # phone-sized scenarios at 360x740 (desktop scenarios keep their size)
PLAYWRIGHT_BROWSERS_PATH='E:\pw-browsers' node tools/smoke.mjs --browser=firefox   # or webkit (phase 9.5)
```

**Firefox and WebKit play the game's audio out loud** (headless Chromium does not). Firefox runs are muted
(`media.volume_scale`); WebKit has no such switch, so warn the owner before a WebKit run. Playwright's Windows WebKit has no Web Audio at all: scenarios marked `webAudio: true` print SKIP there and the game's no-Web-Audio warning is allowed (2026-12-03: 52 passed, 4 skipped with `--jobs=4`; the owner's antivirus had to allow `E:pw-browsers` first). On the owner's PC the two
browsers live in `E:\pw-browsers` (Playwright 1.63 builds, installed 2026-11-30).

Starts its own static server on a free port (serving `sites/fsociety00/public` on `127.0.0.1`,
so the DEV console is available: it runs on localhost and `*.workers.dev` previews only), launches headless Chromium through Playwright,
and drives the game. Every scenario fails on any `console.error`, uncaught exception, failed
request or HTTP status >= 400.

Scenarios cover the README's *Standard smoke test*: both trust branches, victory, lock-out and
trace-expiry game overs, reboot, the desktop / 390x844 mobile / reduced-motion variants, keyboard
focus order, the missing-key-material fallback, and aborting the story at four different moments.

Notes:

- Playwright is not a dependency of this repo. The script looks for it in `$PLAYWRIGHT_MODULE_PATH`,
  the working directory, and the usual global locations (`/opt/npm-tools`, `/opt/node-tools`, the npm
  global root). Install it yourself if none is found: `npm i -D playwright` outside the repo.
- Chromium comes from `$PLAYWRIGHT_BROWSERS_PATH`. Never run `playwright install` in the cloud container.
- The skip control is held with a **real** mouse press (or keyboard), not a synthetic `pointerdown`:
  the game calls `setPointerCapture`, which throws for pointer ids that do not exist.
- Set `SMOKE_SITE_DIR=<copy of sites/fsociety00/public>` to test a snapshot while you keep editing; set `SMOKE_SHOTS=<dir>` to get a screenshot when a scenario fails.
- Audio cannot be heard in headless runs. The smoke only checks that nothing throws, that no `AudioContext` exists before the launch click, and that a reboot leaves no source node running (a test-only probe installed with `addInitScript`; the game exposes no global). Levels and tails are in `audio-lint.mjs`.
- **Trace window in tests (phase 4b.0b).** The shipped window after the trust choice is 300 s (`TRACE.afterTrust`). The timing scenarios (trace expiry, lost evidence, hints) would need minutes of real time at 300 s, so the runner serves the page a `story-data/constants.js` whose `afterTrust` is `TEST_WINDOW` (120 s) through a Playwright route; every other number follows from it (map, loss thresholds as a share of the window, `ETA RESET`). The shipped code has no test hook. A scenario with `shippedWindow: true` is served the real file (`reduced: the shipped trace window ... is five minutes`). If you rename or reformat the `afterTrust:` line the runner stops at startup instead of silently testing the wrong window.
- A full run takes a few minutes because the story runs in real time (scenarios run in parallel).
- **The Czech page (phase 10).** Scenarios whose name starts with `czech` open `/cs/` (a scenario's `path: 'cs/'`): the
  launch screen and the EN/CZ links and `hreflang` on both pages, key layers 1 and 2 and `source index.html` showing
  `/cs/index.html` (still redacted), the board in Czech, both trust routes to the end (desktop and phone), three hints
  whispering layer 3 to the console, the lock-out and TRACED with their Czech panels. The helpers take the English
  marker lines and, on `/cs/`, wait for their Czech text from `js/i18n/cs.js` (`L()` in the script), so the English
  scenarios check exactly what they checked before. Any `[i18n] missing cs` warning fails a Czech scenario, like any
  other console warning. `node tools/smoke.mjs --only=czech` runs just these (about a minute).

## `validate-story.mjs` — story data and engine check (phase 3)

Since phase 4.3 it also drives the real `hacking-commands.js` with a fake clock (scan, intercept, dump, decrypt, connect, trace ending during a decrypt) and checks that the command text uses only documentation-range addresses and never prints a key layer.

```sh
node tools/validate-story.mjs            # self-test, then validate and dry-run the story data
node tools/validate-story.mjs --verbose  # also list the cues and labels the story uses
```

Needs no browser and no server (about a second). Step 1 runs small fixture stories through the engine and checks
that it reports every kind of mistake (unknown node type or field, missing label, bad cue, choice without a target ...)
and that branches, choices, `end` and the skip rules behave. Step 2 loads `js/story-data/index.js`, validates it
against the real registries (`js/audio/patches.js` cues and scenes, the case file API in `js/casefile.js`, the glitch
names) and walks the story with a recording host once per combination of choices. `run` nodes (bespoke visual beats)
are not called in a dry run, so it proves the node graph, not what the screen looks like. Exit code 1 on any problem.

Phase 4 added an **evidence** section: it validates `js/story-data/evidence.js` (unique ids and short codes, types, `found`
values, positions, `links`/`requires`/`connects` ids, no `requires` cycle, scan and intercept tiers without gaps, every
record reachable on both trust routes, encrypted and fragile records only where the original puzzle path stays open, no
text that prints a key layer), proves with 17 mutations of the real data that each kind of mistake is reported, and
checks that every `discover('<id>')` call, every `caseFile('discover', '<id>')` story node and every id in
`story-data/level01.js` names an existing record that a plain `discover` may reach.

Phase 10 added a **Czech text** section: no key is in two parts of `js/i18n/cs/*.js`; every text the game asks for has a
Czech entry (string literals given to `t()` / `tn()` and both branches of `t(a ? 'x' : 'y')`, every key looked up while
the validator ran the story and the case file, and the story data the endings, the ghost script and the hacking commands
translate when they show it); no entry is left over (its key no longer appears in the code); placeholders match; counted
phrases have three forms; the third voice's Czech lines keep its rules; Czech text uses documentation-range addresses
only; and `cs/index.html` is `lang="cs"`, has the `hreflang` links, links the English page, loads assets by absolute
paths and has the same `sdb9` lines (key layer 1, margin note) byte for byte as the English page.

## `transcript.mjs` — playthrough text recorder and differ (phase 3)

```sh
node tools/transcript.mjs --out=/tmp/before                  # record 6 scripted playthroughs (reduced motion, ~1 min)
node tools/transcript.mjs --site=<copy-of-public> --out=/tmp/after
node tools/transcript.mjs --diff=/tmp/before,/tmp/after      # lines present in only one of the two recordings
node tools/transcript.mjs --out=/tmp/cs --lang=cs            # the same runs on the Czech page /cs/ (phase 10)
```

Plays both trust routes to victory (every shell command, the ghost prompt), the `abort` ending and the lock-out in
reduced motion and saves the terminal text, plus two captures taken the moment a marker line appears (`boot`, `transmission`: the story wipes those lines from the screen), with random parts normalized (relay IPs, latencies, redaction blocks,
kernel timestamps, memory counter), so two recordings of the same build are identical. Used in phase 3 to check that
every story line that was not changed on purpose is still there. `--diff` compares sets of lines, not their order,
and exits 1 when anything differs. To record the baseline of an older commit, check it out into a scratch directory and
pass its `sites/fsociety00/public` as `--site`. It judges text only, not looks or sound.

`--lang=cs` (phase 10) opens `/cs/` instead: the scenarios wait for the Czech text of their marker lines (looked up in
`js/i18n/cs.js`) and print every `[i18n] missing cs: …` warning of the run as a problem, which makes it the quickest way
to find untranslated text.

## `audio-lint.mjs` — audio engine lint (phase 2)

```sh
node tools/audio-lint.mjs                 # every cue, alias and bed; prints a table
node tools/audio-lint.mjs --only=trace    # names containing "trace"
node tools/audio-lint.mjs --json          # machine-readable
```

Loads `js/audio.js` in headless Chromium and renders everything through an `OfflineAudioContext`
(seeded random, so a run is repeatable). Checks, per cue (and per sample parameter set of a reactive cue):
no exception, no `console.warn` (unknown cue), no NaN/Infinity, not silent (RMS floor), a peak at least 9 dB
under full scale (the real loudness gate: nothing may rely on the output limiter), and silence after the duration
`audio.duration()` declares. The master chain's soft clip tops out near -2.3 to -2.9 dBFS, so the "-1 dBFS" check cannot fail
by itself; a separate row drives two cues at 200x gain to prove the limiter holds. For beds: audible while
running, silent after `setScene('idle')` (nodes stopped on the audio clock), no click when crossfading
through every scene. Also: rate-limited cues admit at most `rate` plays per second, `trace.js` modes (a running trace holds at 10 s and reads TRACE PENDING, frozen holds, lethal expires, `close()` reads TRACE CLOSED, a session is required), and `stopAll()` leaves no
pending source node and no sound, `trace-sound.js` thresholds and `trace.js` `onSecond` (about 5 s of real time).
Exit code 1 on any problem. The voice clip is a file and is skipped.
It judges numbers, not taste: the owner still has to listen (listening checklist in the phase 2 PR).

## `perf.mjs` — frame-time benchmark (phase 5)

```sh
node tools/perf.mjs                       # 60 s of boot + 20 s idle on the Level 01 shell, 390x844, CPU 4x slower
node tools/perf.mjs --runs=3              # repeat (the numbers are noisy; compare medians)
node tools/perf.mjs --site=<copy-of-public> --throttle=6 --boot=30 --puzzle=10 --query=perf=lite
```

Starts its own server like `smoke.mjs` (same Playwright lookup), opens a 390x844 DPR 2 touch page, slows the page's
main thread with CDP `Emulation.setCPUThrottlingRate`, and reports per scene: rAF frames, fps, p50/p95/max frame
time, dropped frames (vsyncs without a frame), **busy %** (main-thread task time / wall time) and **style+layout**
ms per second (CDP `Performance.getMetrics`). Exit code 1 on a page error.
Limits: headless Chromium does not throttle raster or compositing, so frame times there are rarely late; busy % and
style+layout are the numbers that move when a CSS animation stops repainting. Neither replaces the owner's real phone.
`--query` appends a query string to the page URL: `--query=perf=full` or `--query=perf=lite` force the game's adaptive
quality mode (phase 5.6). Without it the 390x844 touch context counts as a weak device and the game picks lite by itself.
At startup the script also self-checks `looksWeak` and `sustainedSlow` from `js/perf.js`.

## `check-animations.mjs` — animate only transform and opacity (phase 5)

```sh
node tools/check-animations.mjs          # lint sites/fsociety00/public/styles.css; exit 1 on any offender
node tools/check-animations.mjs --list   # also print every @keyframes and what it animates
```

Fails when a `@keyframes` block animates anything but `transform`, `opacity` (and the discrete `visibility`), or a
`transition` names another property (or `all`). Setting a property on a class toggle is fine. 74 offenders at the
start of phase 5; the phase brings it to zero.

## `a11y.mjs` — accessibility audit with axe-core (phase 9.6)

```sh
node tools/a11y.mjs                      # every screen at 1280x800, reduced motion; exit 1 on any violation
node tools/a11y.mjs --viewport=390x844   # the same at phone size
node tools/a11y.mjs --json               # machine-readable
```

Plays through the launch dialog, boot, trust choice, Level 01 shell, case board, source viewer, developer console and
the game-over panel (a 20 s trace window is served to the page) and runs axe-core's WCAG 2.1 A/AA rules on each, then
does the same on the Czech page `/cs/` (screens named `cs: ...`, phase 10).
axe-core is a dev-only download, looked up in `$AXE_CORE_PATH`, `E:\node-tools\node_modules`, the working directory
and the npm global root. Status (2026-11-30): 11 findings, listed with their fixes in the phase 9 file's resume point.
It judges markup, not experience: a screen-reader run by a person is still needed.

## `check-fonts.sh` — minimum font size

```sh
tools/check-fonts.sh          # the whole stylesheet (since phase 7.1 nothing is skipped)
tools/check-fonts.sh --all    # same; kept so old commands still work
```

`tools/check-fonts.sh --main` checks the main site instead (its root is a plain 16px, so that is the floor).

Fails when a declaration can render below 11px: px values under 11, and em/rem values that fall under
11px at the smallest root size (18px). `max(11px, 0.6em)` floors are accepted.

## `contrast.mjs` — WCAG contrast

```sh
node tools/contrast.mjs '#1a8f3a' '#000'                 # one pair: foreground background
node tools/contrast.mjs '#1a8f3a/#000' '#7a7a7a/#000'    # several fg/bg pairs
node tools/contrast.mjs --audit [css-file] [background]  # every hex `color:` in a stylesheet
```

Prints the ratio and PASS/FAIL against 4.5:1 (AA, normal text). `--audit` ignores opacity and the real
background behind each rule, so treat it as a lead generator, not a verdict. Dark colors that are only used
as text on light hover fills (`#000`) show up as LOW and can be ignored.

## `main-site.mjs` — main site checks (phase 8)

```sh
node tools/main-site.mjs                 # all checks, Chromium, ~20 s
node tools/main-site.mjs --shots=DIR     # also full-page screenshots at 360/390/768/1280 px (and /cs/ at 360/390/1280) + overflow check
```

Serves `sites/main/public` on a random local port and checks: no console errors or failed requests; axe-core
WCAG 2.1 A/AA with and without reduced motion; keyboard walk (skip link first, focus outlines; every row of the About map links to a project card, its wires
finish drawing, the motto's Czech half has `lang="cs"`, the language chart adds up to 100% and its bars finish growing, the LANGUAGES stat matches its rows; the `fsociety` easter
egg dialog takes focus and Escape returns it); external links (`rel`, icon, "(opens in a new tab)"); landmarks,
heading order, no `aria-label` on role-less div/span; the project card's `pointermove` reads no layout; every
reveal item reveals once and none sits in a CSS-animated ancestor; with reduced motion no running animation,
no smooth scroll and no hover movement; the 404 page and the devlog; the canonical and link-preview meta; the Czech page `/cs/` (same cards, case files, origins rows and log lines as the English page, `hreflang` both ways, axe, every case file opens, the script's Czech strings). Same Playwright and axe-core lookup as `a11y.mjs`. Exit code 1 on a failure.

## `make-og.mjs` — main site link-preview image

```sh
node tools/make-og.mjs   # writes sites/main/public/og.png (1200x630)
```

Renders the Open Graph image from HTML inside the script (text and colors there). Rerun after changing it. Uses Playwright.

## `langs.mjs` — refresh the main site's language chart

```sh
node tools/langs.mjs                # fetch with gh, rewrite index.html and cs/index.html
node tools/langs.mjs --dry-run      # print the table only
node tools/langs.mjs --save=FILE    # also keep the fetched bytes as JSON
node tools/langs.mjs --data=FILE    # use saved bytes, no network
```

Reads GitHub's language stats (bytes per language) of every non-fork repository of the owner with the
`gh` CLI, so it must be logged in as the owner to see the private ones. It sums them, rounds the shares so
they add up to 100, and rewrites the rows of "What I write in" (`<ol class="lang-chart">`), the note under
it and the LANGUAGES / JAZYKŮ number in the projects heading on both pages. Repository names go to the
console only, never to the pages. Settings at the top of the script: which repository belongs to which
project card (`PROJECTS`), which languages count as shaders or scripts (named in the note, no bar), and
display names (Batchfile is shown as Batch). Running it twice with the same data changes nothing. Then
run `node tools/main-site.mjs`. Not run in CI: the workflow's token cannot see private repositories.

## Known flakiness and cost (added 2026-10-13)

- Phase 4 (27 scenarios): all at once, two scenarios failed with `AudioContext encountered an error from the audio device` and two real-time ones timed out in `reachTrustChoice`; the runner now caps the parallel scenarios (`--jobs`, default 14) and the full run then failed only `reduced: typing ticks are rate limited ...` (it also failed on baseline `main` in a parallel run and passes alone: its 30 instant keystrokes are spread over time under load).
- In a **parallel** run two scenarios (`reduced: log role...` and `desktop: trust unknown -> victory`) once timed out (14/16); run alone (`--only=...` or `--serial`) they passed 16/16. If a full run shows 1-2 failures, rerun just those scenarios before concluding anything. Do not "fix" a timeout by deleting an assertion.
- A full run takes minutes because the story runs in real time. On a limited usage budget: run `node --check` on changed files for wip commits, run the relevant `--only=` scenarios while developing, and the full suite when a sub-step is finished and before the handoff. Save the output to a file and show only the summary (`tail`).
- The suite does not check that no `AudioContext` exists before the launch click, nor `body.quiet-motion` without the media query (phase 2 adds both).

