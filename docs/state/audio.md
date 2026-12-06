# Audio

Valid on `main` at `9cde29f` (phase 9; phases 5, 6, 7 and 9 were merged on 2026-12-03). Nothing under `sites/fsociety00` changed after that until phase 10 (phase 8 touched only `sites/main`; checked with `git diff` on 2026-12-06). Phase 10 (PR #32, merged 2026-12-06) added the Czech page `/cs/` and the `t()` text table; the lines that mention phase 10 describe it. Each phase PR updated this file with its own changes; the 2026-12-06 docs pass fixed this line but did not re-verify every claim line by line: treat older claims as unverified. **Phases 5 to 9 have not been tested on a real device yet.** Cue list with callers: [`../overhaul/audio-cues.md`](../overhaul/audio-cues.md).

- `js/audio.js` is a thin controller; the sounds are **data** in `js/audio/patches.js` (cues and 4 ambient beds) and the Web Audio code is in `js/audio/render.js`.
- API: `play(name, params?)`, `setScene`, `scene()` (the current scene, read-only; phase 7.4), `unlock`, `list()`, `duration()`, `stopAll({ beds })`, `dispose()`, `pendingNodes()`, `prepare()`. Without Web Audio `unlock()` warns once and resolves, and the game runs silently (phase 9.6). The developer console (`js/dev/sounds.js`) lists every cue and scene from these registries.
- The AudioContext is created only after the launch click (smoke test asserts it).
- `js/trace-sound.js` plays the trace tick (every second), warning (120 s) and critical (60 s, 10 s) sounds via `trace.js`' `onSecond`.
- Typing uses `key-tick` (rate limited; auto-typed story text ticks softly). A voice in `story-data/voices.js` may name its own `tick` cue; the third voice `<???>` uses `key-tick-mystery` (also for its random lines in the board terminal) (a rounder, lower blip, same rate limit; the last cue of the table because the audio lint draws random numbers in table order). Not heard by anyone yet.
- The session abort hook stops cues and the voice clip (`stopAll({ beds: false })`, scene `idle`).
- New cues that nothing plays yet are registered only; phases 3, 4 and 6 wire them. No master volume API.
- The TRACED game over (phase 6, `story-data/traced.js`) plays `trace-expire`, `traced-alert`, `breach-alert`, the `progress-*` cues, `system-takeover`, typing ticks for the remote operator, `cmd-fail` once (input locked) and `session-kill`, then **`audio.stopAll()` with beds** for the hard cut (abrupt on purpose: ~1.2 s of silence), then scene `shutdown` (`ambient-traced`) under the game-over panel. Unverified by ear.
- Unverified: nobody has listened yet (owner checklist "Phase 2 only"); the Firefox/Safari fallback for `cancelAndHoldAtTime` has never run.
- Lint: `node tools/audio-lint.mjs` (see `tools.md`).
