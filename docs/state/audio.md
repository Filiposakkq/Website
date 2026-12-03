# Audio

Valid after: phase 6 (PR #17 on branch `overhaul/phase-6-traced`, stacked on phase 5 PR #16; neither merged yet; the phase 5 and 6 parts were checked against the code on 2026-11-30, the rest is as written by earlier phase PRs: unverified; **nothing of phases 5 and 6 has been tested on a real device yet**). Cue list with callers: [`../overhaul/audio-cues.md`](../overhaul/audio-cues.md).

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
