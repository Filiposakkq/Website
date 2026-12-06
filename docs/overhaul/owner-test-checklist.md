# Owner test checklist (for the owner, not for Claude agents)

Agents run `node tools/smoke.mjs`; it cannot judge looks, sound, touch or real devices. This is what **you** test on the Cloudflare **preview URL** of a pull request before merging it. Copy the checklist into the PR description, tick it, and write down anything odd (device, browser, what you did, a screenshot). About 10-15 minutes per device.

Tip: for a real "first visit" test use a private/incognito tab, so nothing is cached.

## A. Phone (real device, preview URL)

Portrait first, then once in landscape.

- [ ] **Launch:** the opening screen fits without horizontal scrolling; tapping the button starts the game. **No sound before the tap.**
- [ ] **Boot:** text is readable (nothing below a comfortable size), nothing is cut off, the rain does not stutter. Screen stays responsive.
- [ ] **Skip control (lower right):** hold it about 3 seconds; it skips the BIOS, then (later) the intro. It does not cover the text you need to read.
- [ ] **Glitches / hello-friend message / logo reveal:** play without freezing; the logo is readable (the FSOCIETY text is legible).
- [ ] **Trust choice:** you can tap `trust <unknown>` or `trust <watcher>` (and also type `1`/`2`).
- [ ] **Puzzle:** the on-screen keyboard opens; the prompt line stays visible above it; `help`, `ls`, `cat inbox/001.msg` (or the watcher log), `hint`, `trace`, `board`, `source map` work.
- [ ] **`unlock`:** a wrong key counts an attempt; the correct key (found from the three layers in the page) unlocks. Three wrong keys give LOCKED OUT.
- [ ] **Trace:** the timer counts down and docks to the corner; letting it run out gives TRACE COMPLETE and the power panel with `[ REBOOT SYSTEM ]`.
- [ ] **Victory path:** `./ghost.sh`, the erased list, the identity reveal, LEVEL 01 COMPLETE.
- [ ] **Reboot** from the power panel returns to a clean start (no doubled text, no stuck timer, no old sound).
- [ ] **Case board:** opens and closes; text readable.
- [ ] **Edge cases:** rotate the phone mid-game; switch to another app and back (the trace keeps running, the rain pauses); lock and unlock the screen; the page does not zoom when you tap the prompt.
- [ ] **Reduce motion** (iOS Settings, Accessibility, Motion, Reduce Motion / Android, Remove animations): the game still plays, the effects are calmer.
- [ ] **Sound** (volume up): cues play after the tap; no harsh clipping or very loud peaks; muting the phone stops it.

## B. Desktop (Chrome, and also Firefox or Safari when you can)

- [ ] **Launch and audio:** no sound before the click; fullscreen works (`F11` or the browser button).
- [ ] **Full playthrough** of both trust routes, one ending each (victory, TRACE COMPLETE, LOCKED OUT; on the watcher route `abort` gives SESSION COMPROMISED).
- [ ] **Keyboard only:** Tab moves between the buttons and dialogs, there is a visible focus ring, no keyboard trap, Escape closes dialogs, typing goes to the prompt without clicking.
- [ ] **The three key layers can still be found:** view-source for the `<meta>`, DevTools for the CSS custom property, the DevTools console for the third part; `cat page/index.html`, `cat page/styles.css`, `cat page/js/source.js` and the hints in the game show them.
- [ ] **Window:** resize the window during the boot and the puzzle (narrow to phone width and back); nothing breaks.
- [ ] **Reduced motion:** DevTools, Rendering, "Emulate CSS prefers-reduced-motion: reduce"; the game plays with calmer effects.
- [ ] **Background tab:** switch tabs for a minute and come back; the trace kept running.
- [ ] **Console:** no red errors during a full playthrough (the intentional `[sdb9]` whisper is expected).
- [ ] **DEV button:** visible on `localhost` and on the preview URL (`*.workers.dev`; from phase 7 on, also through Shift+Alt+D), **never on the live sites** (`filiposakkq.dev`, `fsociety.filiposakkq.dev`). Tell me the exact preview hostname you see, and check in Cloudflare that the production Worker's own `workers.dev` URL is turned off (otherwise the console would show there).
- [ ] **Developer console (phase 7):** LIVE STATE updates; JUMP TO works from anywhere (also from a game-over panel via Shift+Alt+D); the PREVIEW STAGE plays effects inside the console only; SOUND plays every cue (handy for the listening checklist); `?perf=full` / `?perf=lite` on the preview URL switch the quality mode.
- [ ] **Performance feel:** the rain and the effects stay smooth on your PC; if you have a slow laptop, test there too.

## Phase 2 only: the audio listening checklist

Agents cannot hear. Use headphones first, then the phone speaker, and play boot, intro, trust choice, puzzle, victory, and once the failure path (let the trace run out). Put "heard it, fine" or what sounded wrong in the PR.

- [ ] Boot beeps, drive seek and the memory sound like old PC hardware, not like a game
- [ ] Typing clicks are subtle, and there is no machine-gun effect when you type fast or hold a key
- [ ] Auto-typed story text ticks softly and not on every letter
- [ ] The trace tick gets higher and faster as time drops (first noticeable around 2 minutes, doubles at 30 seconds); the critical state is unmistakable but not painful
- [ ] "hello, friend." plays at the right moment and the bed does not mask it
- [ ] The beds change smoothly between scenes: boot, story, ghost, puzzle, shutdown. No clicks or pops
- [ ] Nothing is louder than the voice clip, and nothing clips or distorts by accident (the intended glitch and alarm sounds are meant to be harsh)
- [ ] After REBOOT there is no leftover sound
- [ ] No sound at all before the first click on the launch screen
- [ ] New cues that nothing plays yet (boot-fail, trust-choice, traced-alert, system-takeover, ...) are listed in `docs/overhaul/audio-cues.md`; phase 7's sound preview panel will let you hear them

## Phase 4 only: the evidence board and the hacking commands

Play once on a phone and once on a desktop on the preview. Agents did not hear any sound and did not use a real touch screen or screen reader.

- [ ] In the shell type `help`: `scan`, `intercept`, `dump`, `decrypt`, `connect`, `trace` are listed
- [ ] `scan` and `intercept` run for a few seconds with a progress line and a sound, the clock keeps counting, and you can still solve the key afterwards
- [ ] `decrypt e13` blocks the prompt for about 8 s; letting the trace run out during it ends the game cleanly and REBOOT works
- [ ] `trace --status` shows a path with relays and a redacted target that fits the phone screen without wrapping
- [ ] CASE FILE opens as a dialog; Escape and CLOSE close it and focus returns to the CASE FILE button
- [ ] Desktop: four panes at once. Phone: four tabs (EVIDENCE, MAP, INTERCEPT, TRACE), big enough to tap, no sideways scrolling of the page
- [ ] Map: drag, wheel or two-finger pinch zoom, FIT button, nodes tappable; selecting a row highlights the node and the other way round
- [ ] CONNECT: select a readable record, press CONNECT TO ..., pick a second one: a good pair reveals an INTEL record, a bad pair costs 3 s of trace
- [ ] Evidence you did not read yet turns `AT RISK` and then `LOST` (scrambled) as the trace runs down (try waiting after `scan` without decrypting)
- [ ] The other trust route's signal shows as `SEALED // OTHER BRANCH`, not as text
- [ ] The board text is readable on the phone (nothing below about 11 px) and the sounds (`board-open`, node select, packets, decrypt progress, breach alert) fit the scene: note which ones are too loud or annoying
- [ ] Tuning feel: could a careful player finish and still use one decrypt; does a lazy player feel the pressure? Numbers are `CASE` in `js/story-data/constants.js`

## Phase 4b only: the case file introduction, the board command line and the 5-minute window

- [ ] **The window:** after you choose who to trust, the clock reads about `05:00` and the voice says "five minutes. no extensions." Does it still feel like pressure? (It is easier than before: tell me if it is too easy. The numbers are `TRACE` and `CASE` in `js/story-data/constants.js`.)
- [ ] **The introduction (4b.1, 4b.2):** right after the inbox message a blue `<???>` says thirteen short lines (one is a faint hint of a secret agency: "this line is encrypted. the agency logs it anyway."), and the CASE FILE button appears in the corner with its first line. Does it feel natural? Is the wording right (it is a draft, cryptic on purpose, and never says who it is)? Does anything contradict what `unknown` or the watcher say?
- [ ] **The return of `<???>` (owner request):** type the key and watch the scene where sdb9 opens: `<???>` says "read it before you run it.", the watcher says the channel is not on his list, `<???>` answers "it is not on any list." and the first voice says "that was not me." Does it fit, and is the place right?
- [ ] **The upload (owner request):** when `<???>` introduces the case file a blue `uploading case_file.agency [####...]` bar runs and a blue receipt says it is property of the agency; the CASE FILE button appears after it. Right pace? In the board, the header says PROPERTY OF THE AGENCY, and now and then (about one command in three, never twice in a row) a blue `<???>` line appears in the board terminal. Too often, too rare, or the wrong lines (`BOARD_MYSTERY`)?
- [ ] **The secure line at the end (owner request):** after LEVEL 01 COMPLETE the watcher tries to reconnect, a blue `establishing secure line` bar runs, the retry is BLOCKED in blue, Mr. Robot says "i did not do that." and `<???>` closes the level ("that door is closed." / "sleep. we will call when it is time."). Does the order and pace feel right, and is the block the way you imagined it?
- [ ] **Its typing sound (nobody has heard it yet):** `key-tick-mystery` should sound clearly different from the clicks of every other voice (a soft, round blip), quiet, not annoying. Is the typing speed right (it is the same as `unknown`)?
- [ ] **Skip:** hold the skip control through the intro: the button still appears (you just do not see the lines).
- [ ] **The board command line (4b.3):** open the board right after the `<???>` lines (before the level brief): the TRACE pane says NO TRACE YET and `scan` answers "no active link yet." Open it at the trust choice: it says TRACE PENDING, `scan` and `decrypt` work and a wrong `connect` costs nothing. After the choice (lethal) a wrong `connect` costs 3 seconds, unread records can be lost, and `scan` from the board is the same scan as in the shell (the second one is the deep scan). `cat`, `ls`, `unlock`, `hint` typed in the board answer "use the shell for that".
- [ ] **Board command line on a phone:** tab COMMANDS, the input stays above the on-screen keyboard (check this on a real phone; it is only checked at 390 x 844 in a headless browser), `open e12` shows the record, Up recalls the last command.
- [ ] **Screen reader (unverified):** the command output is a log region; the progress bar is silent, the start and the result are read. Is that enough?
- [ ] **Trace sounds:** with the longer window the first three minutes only tick; the first warning comes at two minutes left, the critical one at one minute. Does that build well?

## Phase 5 only: animations, trace effects, performance

Play once on a phone and once on a desktop on the preview. Agents only saw headless screenshots: nobody has seen these move on a real screen.

- [ ] **Glitches:** during the intro, do the glitches look different from each other and good? `slice` now has horizontal tear bands, `invert` is a colour-shifted negative (no white flash), `rgb` splits pink/cyan. Is the white `flash` too strong?
- [ ] **Boot:** after INITIALIZE the screen opens from a line and flickers twice, with a scanline pulse. Too much, too little?
- [ ] **Scene changes:** the two cuts to black in the intro (after the boot, and after the wipe) now tear sideways with static first. Does it read as a cut?
- [ ] **Voices:** the watcher's first line (and the blue `<???>`'s first line) flickers in like interference. Readable, not annoying?
- [ ] **Trace:** the HUD flies from the centre to the corner (does the jump from two lines to one at the start look wrong?); with 2 minutes left it glows and a red vignette appears at the screen edges, under 1 minute both pulse faster; the rain speeds up. Too strong or too weak? On a phone the HUD must not cover the ghost panel's label.
- [ ] **Choices and board:** the trust cards rise from below one by one, the chosen one pulses and the other fades. The CASE FILE board glitches in and its entries flicker in. Timing OK?
- [ ] **Shutdown / game over:** the big title has a red/cyan colour split: still easy to read? (The full TRACED sequence is phase 6.)
- [ ] **Skip control:** reads HOLD TO SKIP BOOT / INTRO, is easy to hold with a thumb, and no boot text hides under it on the phone.
- [ ] **Smoothness:** does anything stutter on your phone? Most phones start in `perf-lite` automatically (no noise overlay, no scanlines, no text glow, half the rain). **Decision for you after this test:** keep lite on phones, or start phones in full quality? (`?perf=full` only works on localhost, so to compare, tell me and I can add a temporary switch for the preview.)
- [ ] **Hover:** the colour changes on hover (skip control, CASE FILE button, DEV buttons) are now instant instead of fading. Fine?

## Phase 6 only: the TRACED game over

Let the trace run out once (spend hints: each costs 30 s). Then reboot and let it run out again.

- [ ] **The sequence:** `*** TRACE COMPLETE ***`, CONNECTION SOURCE IDENTIFIED, a fast triangulation bar, a redacted LOCATION and `IP: 203.0.113.███ → [YOUR NODE]` (all fake on purpose: the game never reads your real IP or location), the takeover lines, then the remote operator types `echo "I can see you."` and `cat /etc/shadow` on *your* prompt. Press a key while it types: one quiet `[input locked ...]` line should appear.
- [ ] **The end:** CONNECTION SEVERED → the screen corrupts and tears away → instant black and about 1.2 s of **silence** → the panel GAME OVER // YOU WERE TRACED / THEY FOUND YOU with your stats. Does the silence feel intended? Is the alarm too loud?
- [ ] **Second time:** the skip control shows HOLD TO SKIP SEQUENCE; holding it jumps to the panel.
- [ ] **Other endings:** three wrong `unlock` keys → the shutdown overlay, then the same panel with LOCKED OUT; on the watcher route `abort` → SESSION COMPROMISED. Wording OK?
- [ ] **Reduced motion (phone setting):** the sequence text appears at once, no corruption effect, then the panel. OK?

## Phase 10 only: the Czech game (`fsociety.filiposakkq.dev/cs/`)

Merged on 2026-12-06 before this test (owner decision), so test it on `fsociety.filiposakkq.dev/cs/`. All Czech text is Claude's draft. The tables are `sites/fsociety00/public/js/i18n/cs/*.js` (English on the left, Czech on the right) and the page `sites/fsociety00/public/cs/index.html`.

- [ ] **Language links:** the launch screen shows EN / CZ; CZ opens `/cs/`, EN goes back. On the main site's Czech page the fsociety00 card opens the Czech game.
- [ ] **Proofread while playing:** the boot story, the trust choice, both notes, help, hints, the case file and board, scan / intercept / decrypt messages, the ending, the game-over panels. Note any line that sounds machine-translated, any wrong gender or case, any English left that should be Czech. (On purpose English: commands, the boot log, packet rows and dumped files, `I can see you.`, `hello, friend.`, `bonsoir.`, voice handles like `<unknown>`.)
- [ ] **Phone (360 px wide if you can):** play both routes to the end (`1` unknown and `2` watcher). Do the longer Czech lines wrap cleanly? Do the board tabs, the state column of the evidence list and the HOLD TO SKIP control fit?
- [ ] **Endings:** let the trace run out once (TRACED, `NAŠLI TĚ`), and lock yourself out once with three wrong keys. Panel text OK?
- [ ] **Key:** the three key layers and `unlock` work the same as in English (the `<meta>`, the CSS variable and the console line are the same as on the English page).

## Main site (filiposakkq.dev, phone and desktop)

The main site is live (phase 8, 2026-12-06). Its checks (`tools/main-site.mjs`) cover accessibility, keyboard and layout; these need your eyes:

- [ ] **Read the copy:** the project cards and every OPEN FILE case file and the whole Czech page (`/cs/`). Everything is Claude's draft.
- [ ] **Language link:** CZ in the header opens `/cs/`, EN goes back; the header fits on your phone.
- [ ] **Case files:** each opens, scrolls on a phone, closes with ×, Escape or a tap outside.
- [ ] **Hover / tap:** the card pictures light up; nothing jumps with reduce motion on.
- [ ] **404:** open `filiposakkq.dev/anything`; you get the "Signal lost" page.
- [ ] **Link preview:** paste `https://filiposakkq.dev/` into Discord or a chat app; the dark red card with "Filiposakkq." shows.

## C. Report format

For each problem: device and OS, browser and version, the steps, what you expected, what happened, screenshot or screen recording. Put it in the PR as a comment or give it to the Claude that fixes it with prompt 4 in `prompts.md`.
