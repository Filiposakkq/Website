# Phase 10 — Czech version of the game at `/cs/`

Read [`README.md`](README.md) first. Added 2026-12-06 at the owner's request (not part of the original plan; the owner's decisions are in the decisions log of the master README).

- **Branch:** `overhaul/phase-10-czech` (from `main` at `01655cf`), worktree `E:\Website\.claude\worktrees\phase-10-czech-03bf79`
- **Depends on:** phases 1–9 and 4b merged (all are).
- **Touches:** a new `sites/fsociety00/public/cs/index.html`, a new `js/i18n.js` and `js/i18n/cs.js`, every module that puts English text on the screen (`story-data/*`, `casefile.js`, `board-ui.js`, `board-commands.js`, `hacking-commands.js`, `level01.js`, `commands.js`, `system-commands.js`, `output.js`, `power-ui.js`, `endings.js`, `quickbar.js`, `source-viewer.js`, `skip-control.js`, `trace.js`, `topology.js`, `tty.js`, `story-choices.js`, `reveal.js`, `audio.js` only for the clip URL), the launch dialog of `index.html` (the EN/CZ link and hreflang), a few `styles.css` rules for the language link, `tools/smoke.mjs`, `tools/a11y.mjs`, `tools/validate-story.mjs`, `sites/main/public/cs/index.html` (the fsociety00 card link), docs.
- **Not touched:** the developer console (`js/dev/*`, `developer-menu.js`) stays English (allowed by the task); the audio cues; the story's structure and timing.

## Owner decisions (2026-12-06)

1. The game gets its **own Czech page at `/cs/`** (`sites/fsociety00/public/cs/index.html`) with a small **EN/CZ link on the launch screen of both pages** and **hreflang** alternates. Reasons: the game deliberately saves nothing, so a switch would be forgotten on reload; a `/cs/` address can be shared; it matches the main site (`filiposakkq.dev/cs/`).
2. **Terminal commands stay English** (`ls`, `cat`, `unlock`, `hint`, `scan`, `board`, …); **everything else the player reads becomes Czech**: story, help texts, case file, evidence, board UI, endings, messages, aria labels.
3. Work it as a **phased plan** in its own session (this file).

## Current state (verified 2026-12-06 at `01655cf`)

- The game is one page (`sites/fsociety00/public/index.html`, `lang="en"`) and ES modules under `js/`. English text lives in about 25 files: story nodes in `js/story-data/*` (built with the constructors in `story-data/dsl.js`: `line`, `type`, `say`, `bar`, `parts`, …), data tables (`story-data/level01.js`, `hacking.js`, `system.js`, `evidence.js`, `endings.js`), and UI strings inline in code (`board-ui.js`, `casefile.js`, `power-ui.js`, `endings.js`, `commands.js`, `trace.js`, `quickbar.js`, `source-viewer.js`, `skip-control.js`, …).
- Assets are mostly resolved against the module URL (`level01.js`: `new URL(file.path, import.meta.url)` for the page files and `elliot-echo.svg`). **Exception:** the voice clip URL `./audio/hello-friend-mr-robot.mp3` (`audio/patches.js`) is resolved against the page by `new Audio(url)`, so from `/cs/` it would 404.
- The page files that `cat page/index.html` and `source index.html` read are fixed to `../index.html` from the module (always the English page).
- The main site already has a Czech page (`sites/main/public/cs/index.html`): `lang="cs"`, hreflang `en`/`cs`/`x-default`, a small `.lang-switch` link in the header, and `script.js` picks strings with `strings[document.documentElement.lang] ?? strings.en`. Its fsociety00 card points to `https://fsociety.filiposakkq.dev/` with `hreflang="en"`.
- The game has **no sitemap and no robots.txt** (nothing to update there).
- The smoke test's static server maps `/` to `/index.html` but not `/cs/` to `/cs/index.html`.

## Design

### How the text is picked (decision, Claude, 2026-12-06)

**One code base, one string table keyed by the English text** (gettext style), not keyed ids and not a second copy of the story:

- `js/i18n.js` exports `LANG` (`'cs'` when `<html lang="cs">`, else `'en'`; read once at load), `t(english, vars?)` and `tn(n, one, other, vars?)` (Czech has three plural forms: the entry for the key `one|other` is an array of three). On the English page `t()` returns the English text (with `{name}` placeholders filled); on the Czech page it looks the text up in `js/i18n/cs.js`. The Czech table is loaded **only on the Czech page** (a dynamic `import()` with top-level `await`), so the English page downloads nothing new.
- A missing entry on the Czech page shows the English text and logs `[i18n] missing cs: …` once (a console warning that the smoke test treats as a failure on `/cs/`).
- The story constructors in `story-data/dsl.js` (`line`, `type`, `say`, `bar`, `parts`, `choice` labels) translate their **literal** text themselves, so the story files keep their English text inline and unchanged; text built at run time by a function calls `t()` with a template itself. System log constructors (`klog`, `svc`, `probe`, `memtest`, `cmd`) and a new `log()` (an untranslated `line`) never translate.
- Data tables and UI code call `t()` explicitly.
- Why: the English story stays readable where it is and its timing, cues and structure exist once; the owner proofreads the Czech as English → Czech pairs in one file; a changed English line makes its Czech entry missing, which `validate-story` reports (the check that every string has both languages).

### What stays English (terms of art, decision, Claude, 2026-12-06; owner to confirm)

- Commands and their arguments, `help` usage lines' command part, file names and paths, process names (`ghost.sh`), the prompt `guest@fsociety00:~$` and `board>`, hostnames, IPs, evidence codes (`e11`), record ids, the key.
- The **voice handles** `<unknown>`, `<watcher>`, `<Mr. Robot>`, `<???>`: they are user names on the terminal and the commands use them (`trust`, `isolate watcher`, `watcher/session.log`); the identity reveal renames `unknown` on screen. Prose that talks *about* a voice is Czech ("nevěř mu").
- The **boot log** (BIOS, GRUB, kernel log, systemd service lines, the login): real machines print it in English whatever the locale. The boot's story lines (the unlisted partition, the three warnings, "unauthorized access detected", the failed trace) are Czech.
- **Page source**: `styles.css`, `js/source.js` (including the layer-3 console message) and the code comments are shared by both pages and stay English; the Czech page's own markup keeps the layer-1 `<meta>` and comment **byte-identical** to the English page. The `[!]` margin note of `cs/index.html` stays English too, like the other two notes (all three are quoted in Czech by their evidence records on the board).
- Raw machine output and file content (decision made in 10.6/10.7): `intercept` packet rows, `dump` file text, `decrypt` frames, the ghost session table, `cat erased.list` with its `ERASED`/`PENDING` rows and the `GHOSTED` stamp, and `I can see you.` (the output of the remote hand's English `echo`). The `scan` table is translated (its words are the tool's own notes), its addresses are not.
- `"hello, friend."` and `"bonsoir."`: the voice clip is English (and stays as it is), so its line on screen stays the words you hear.
- Words a Czech player expects in English in a hacker/terminal setting: `GAME OVER`, `LEVEL 01`, `OK`/`FAILED`, `ACCESS GRANTED`, `ROOT`, `PID`, `IDS`, the `[ALERT]` tag. Each is listed in `cs.js` as identical, so the completeness check still sees it. (Changed in 10.2: the HUD's `TRACE` label is Czech after all, `TRASOVÁNÍ ZA 04:49`, so it reads as one phrase with the clock.)
- Terms used throughout: trace = trasování, relay = relé, case file = spis, evidence board = nástěnka (důkazů), record = záznam, guest (session) = (relace) hosta, `[REDACTED]` = `[UTAJENO]` where it is prose (redaction inside machine output and page source stays as it is).

### How the Czech reads (decision, Claude, 2026-12-06)

- The voices **tykají** (informal "ty"), lowercase and short as in English (story bible section 5).
- The **player's gender is unknown**: no past participles or adjectives about the player ("you were traced" → "našli tě", "you're on your own" → "teď jsi na to sám/sama" is avoided: "teď už ti nikdo nepomůže"). `validate-story` cannot check this; it is on the owner's proofreading list.
- `<unknown>` / Mr. Robot and `<watcher>` are male (the English already says "he"); `<???>` never refers to itself by gender and says "we" for the agency.
- Everything is **Claude's draft** for the owner to proofread (header of `cs.js`, the PR, the owner checklist).

### `source index.html` on `/cs/` (decision, Claude, 2026-12-06)

`cat page/index.html` and `source index.html` read **the page the player is on** (`/cs/index.html` on the Czech page), so the source matches what view-source shows. Its layer-1 `<meta>` and comment are the same bytes as on the English page, so the clue regex, the redaction regexes (`LEVEL01_SOURCE_FILES[...].redact`) and the margin note work unchanged. `styles.css` and `js/source.js` are the same files for both pages.

### The Czech page

- `cs/index.html`: `lang="cs"`, Czech title/description/OG text, hreflang `en` / `cs` / `x-default` (also added to the English page), the same body as the English page with Czech text, and every asset by an absolute path (`/styles.css`, `/favicon.svg`, `/js/story.js`).
- The language link sits in the launch dialog only (the game saves nothing, a switch mid-run would restart it): `EN` on the Czech page, `CZ` on the English one, with `hreflang` and a screen-reader name in the other language (the main site's pattern). It is at least 44 px on touch and 11 px text.
- The voice clip URL becomes absolute from the module (works from any path).

## Sub-steps (checkpoint rows)

1. **10.0 Plan** — this file, tracker and decision rows in the master README, the `CLAUDE.md` exception.
2. **10.1 Plumbing** — `i18n.js`, an empty `cs.js`, the DSL translation, the asset and page-source URLs, `cs/index.html` (English text for now), the EN/CZ links and hreflang, the smoke server serves `/cs/`. English must be unchanged: `tools/transcript.mjs` before/after shows no difference; full smoke green.
3. **10.2 UI chrome and launch screen** — `cs/index.html` in Czech, the power panel, shutdown overlay, skip control, case trigger, terminal labels and announcements, quick bar, source viewer, trust choice cards.
4. **10.3 Boot and intro story** — the boot's story lines, the transmission, inbox, `<???>`'s briefing, the LEVEL 01 brief, the cut-off, the watcher, the trust choice and both routes.
5. **10.4 Level 01 and help** — `story-data/level01.js`, `level01.js` messages, `help` summaries (`commands.js` and every registration), `system-commands.js` / `story-data/system.js`, hints, `trace`.
6. **10.5 Case file, evidence, board** — `story-data/evidence.js`, `casefile.js`, `board-ui.js`, `board-commands.js`, `topology.js`.
7. **10.6 Hacking commands** — `story-data/hacking.js`, `hacking-commands.js`.
8. **10.7 Ghost, ending, endings, TRACED** — `story-data/ghost.js`, `ending.js`, `endings.js`, `traced.js`, `endings.js`, `reveal.js`, `ghost.js`.
9. **10.8 Tests** — `validate-story`: every translatable string has a Czech entry, no stale entries, placeholders match, the third voice's Czech lines keep its rules, no key text in Czech. Smoke on `/cs/`: launch in Czech, both trust routes to victory, TRACED, LOCKED OUT, key layers and `unlock`, `source index.html`, no `[i18n]` warnings, no English leaks in the main routes (a word list), the language links. `a11y.mjs`: every screen of `/cs/` too.
10. **10.9 Links and docs** — the main site's Czech fsociety00 card points to `/cs/`, docs (`docs/state/*`, `tools/README.md`, `README.md`, `CHANGELOG.md`, owner checklist, story bible note), PR (not merged).

## Verification

- `node tools/validate-story.mjs` (including the both-languages check), `node tools/smoke.mjs` (English scenarios unchanged plus the Czech ones), `node tools/a11y.mjs` (both pages), `bash tools/check-fonts.sh`, `node tools/check-animations.mjs`, `node tools/main-site.mjs`, CI on the PR.
- `node tools/transcript.mjs` before and after: the English text of the six scripted playthroughs is unchanged.
- Owner: proofread `js/i18n/cs/*.js` and `cs/index.html`; play `/cs/` on a phone (both routes, victory, TRACED); check that the Czech lines fit the screen on a 360 px phone.

## Done when

The Czech game at `/cs/` works end to end (both trust routes, victory, TRACED), the English game is unchanged, every check passes locally and in CI, the docs match, and the PR is open with the proofreading and phone-test list for the owner.

## Checkpoint log

Commit and push after **every row** (see "Checkpoints" in the master README). Status `todo` / `in progress` / `done` / `wip` / `skipped`.

| Step | Status | Commit | Notes |
|---|---|---|---|
| 10.0 Plan | done | (this push) | phase file, tracker row, three decision rows, `CLAUDE.md` exception |
| 10.1 Plumbing | done | 67826ff | i18n.js, cs.js + parts, DSL translates, boot log via `log()`, clip URL and `page/index.html` fixed, `cs/index.html`, EN/CZ links + hreflang, tool servers serve `/cs/`. English transcript of the six scripted runs identical to `main` (transcript.mjs, the earlier goto timeout was a one-off); full smoke 56/56 on 67826ff (**last green commit: 67826ff**); transcript.mjs board wait fixed (`.case-dialog[open]`) |
| 10.2 UI chrome and launch screen | done | 31200e9 | power panel, skip control (whole phrases), HUD labels, terminal and quick-bar labels, source viewer (`tn` plurals), say announcements, trust-choice errors; `cs/ui.js` |
| 10.3 Boot and intro story | done | 31200e9 | `cs/story.js`; two run-time lines became templates (`[ALERT] {ip} flagged`, `ETA RESET: {clock}`); checked in Chromium up to the trust choice |
| 10.4 Level 01 and help | done | 31200e9 | `cs/level.js`; help summaries translate in `commands.js helpLines` (`summaryVars` for the hint cost); system output stays English |
| 10.5 Case file, evidence, board | done | 9f460fd | `cs/board.js`: board panels, states, tabs, timeline, assessment texts, the 22 evidence records (margin notes quoted in English with a Czech gloss), board commands and `<???>`'s board lines, trace meter. Czech state column and tabs get a little more room (`:lang(cs)` rules in `styles.css`). `transcript.mjs --lang=cs` plays the six scripted runs on `/cs/` (Czech marker lines from the table, `[i18n]` warnings reported): all six finish; the only missing entries left are 10.6/10.7 text. English transcript still identical to `main` |
| 10.6 Hacking commands | done | eff2d15 | `cs/hacking.js`: help summaries, scan titles and table words, intercept titles, every message, result lines (`nové uzly: 2`, `[důkaz] e12 …`), trace-path labels (`ty`, `relé 1`, `cíl`, `[UTAJENO]`). Packet rows, dumped files and decrypted frames stay English (raw machine output) |
| 10.7 Ghost, ending, endings, TRACED | done | acfbac1 | `cs/endings.js`: <???>'s return, sdb9 opening, the ghost script and panel, the first voice and assessments, the reveal, the secure line, shutdown, game-over panels and stats, the takeover, TRACED. The erased list and the ghost session table are `log()` (file content). A game-over title is one two-line key (`'SESSION\nCOMPROMISED'` → `RELACE / NARUŠENA`) so the words agree. `transcript.mjs --lang=cs`: all six runs finish with **no** `[i18n] missing` warning, and what stays English in them is machine output, commands, the boot log and the two clip lines. English transcript identical to `main` |
| 10.8 Tests | done | 08d48b5 | `validate-story` "Czech text" section: every static `t('…')`/`tn(` key, both ternary branches, `usedKeys()` of the story data and the data tables read through `t` (hacking messages, scan and intercept words, board strings, topology labels, ghost panel, game-over texts, assessments, timeline kinds) has a Czech entry; no key in two parts; no stale entry; placeholders match; plurals have three forms; two-line keys stay two lines; Czech `<???>` lines lowercase, keyless and nameless; documentation-range addresses only; `cs/index.html` (lang, identical `sdb9` lines, hreflang both ways, launch links, absolute assets). `smoke`: the helpers look up the Czech text of their English marker lines (`L()`), and 5 `czech …` scenarios: launch screen and links, key layers + `source index.html` + board + `unknown` victory, phone reduced `watcher` victory, hints + lock-out panel, trace expiry → TRACED panel; full run 61/61. `a11y`: the same screens on `/cs/`, clean at 1280x800 and 390x844 (found the Czech name of the map's FIT button: fixed, `Celá mapa`) |
| 10.9 Links and docs, PR | done | d50da5e | the main site's Czech fsociety00 card opens `https://fsociety.filiposakkq.dev/cs/` (`hreflang="cs"`), checked by `main-site.mjs` (42/42; 40/40 after merging `main` at `ad74fe5`, which removed the devlog checks); CHANGELOG, README, owner checklist ("Phase 10 only: the Czech game"), story bible section 5, tracker row, `docs/state/tools.md`. `check-fonts` (both), `check-animations` pass. PR #32 to `main`, CI green (5/5), merged on the owner's word 2026-12-06 (squash) |

## Implementation notes

### Resume point (2026-12-06, merged)

- Phase 10 is merged (PR #32, squash, 2026-12-06; the owner asked to merge before proofreading). Still open, for the owner: proofread `js/i18n/cs/*.js` and `cs/index.html`, the phone test (owner checklist "Phase 10 only"). Fixes from that go on a new branch from `main`.

### Resume point (2026-12-06, after 10.9) (historical)

- Phase 10 is done on the branch and the PR to `main` is open (not merged: the owner proofreads the Czech, tests on a phone and merges). If CI or review asks for changes, fix them on this branch.

### Resume point (2026-12-06, after 10.8) (historical)

- 10.1–10.8 done and pushed (last green commit: the 10.8 push, smoke 61/61). **Next: 10.9**: the main site's Czech fsociety00 card already points to `https://fsociety.filiposakkq.dev/cs/` in the working tree with a `main-site.mjs` check (run `node tools/main-site.mjs`), then CHANGELOG, README, owner checklist (Czech proofreading and phone test), story bible note, tracker row, and the PR to `main` (not merged).

### Resume point (2026-12-06, after 10.7) (historical)

- 10.1–10.7 done and pushed: every text of the game has a Czech entry (the transcript tool finds none missing). **Next: 10.8 tests**: `validate-story` (every static `t('…')` / `tn(` key and every DSL-recorded key has a Czech entry, no stale or duplicate keys across `i18n/cs/*.js`, placeholders match, plural arrays have three forms, Czech third-voice lines lowercase and keyless, Czech page redaction and layer-1 lines byte-identical), `smoke` (Czech scenarios on `/cs/`: launch + language links, both trust routes to victory, TRACED, lock-out, key layers and `unlock`, `source index.html` reads `/cs/index.html`, no `[i18n]` warnings), `a11y` (`/cs/` screens). Then **10.9** (main-site link, docs, PR).

### Resume point (2026-12-06, after 10.5) (historical)

- 10.1–10.5 done and pushed. **Next: 10.6** (`story-data/hacking.js` MESSAGES, pass titles and row words, `TOPOLOGY_NODES` labels ≤ 8 characters; `hacking-commands.js` inline lines such as `new nodes: {n}`, `read with: …`, `captured: …`, `decrypting …`; the hacking command summaries `map the network` …), then **10.7** (ghost, ending, endings, TRACED, reveal: run `node tools/transcript.mjs --out=<dir> --lang=cs` and translate every `[i18n] missing cs` it prints; the ghost session table and `erased.list   ghost.sh` should become `log()`; "hello, friend." and "bonsoir." are identity entries). Helpers used so far live in the session scratchpad only (key scan: static `t('…')`/`tn(` literals vs the table; duplicate keys across parts): 10.8 moves both into `validate-story`.

### Resume point (2026-12-06, 10.1 wip) (historical)

- 10.1 plumbing is written and pushed as wip (see the Checkpoint log row). The Czech page boots in Chromium and only warns `[i18n] missing cs` (expected: the tables are empty). **First thing next:** find why `node tools/transcript.mjs --out=<dir>` now times out on `page.goto` for the English page (validate-story passes; suspects: the server line changed in `transcript.mjs`, or the voice clip URL in `audio.js`), then diff against an English recording of `main` (the tool's board wait was fixed to `.case-dialog[open]` in this push), run the full smoke, mark 10.1 done. Then 10.2–10.7 fill `js/i18n/cs/*.js`. Machine-output lines such as `erased.list   ghost.sh` and the ghost session table should use `log()` (untranslated).

### Resume point (2026-12-06, after 10.0) (historical)

- Branch `overhaul/phase-10-czech` pushed, worktree `E:\Website\.claude\worktrees\phase-10-czech-03bf79`. Only docs changed so far. Next: **10.1** (record an English transcript with `node tools/transcript.mjs --out=<scratch>/en-before` first, then build the plumbing and diff).
