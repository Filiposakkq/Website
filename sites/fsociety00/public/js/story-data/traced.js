// The TRACED game over (phase 6): what plays when the trace reaches 00:00. Story-engine data like the rest of the
// story; ../endings.js runs it with its own engine on the current session (so a reboot aborts it).
//
// SAFETY: every location, address and coordinate here is fiction. Addresses are from the documentation ranges
// (192.0.2.x, 198.51.100.x, 203.0.113.x) or redacted with █. Nothing in this sequence may read the player's real IP,
// location, timezone or device. tools/validate-story.mjs enforces both.

import { line, blank, bar, cmd, sfx, scene, wait, flash, gfx, rain, run } from './dsl.js';

const REMOTE = 'guest@fsociety00:~$ ';

export const TRACED = {
  reason: 'TRACE COMPLETE',
  nodes: [
    // 1. identification
    scene('intrusion'),
    sfx('traced-alert'),
    wait(700),
    line('> CONNECTION SOURCE IDENTIFIED', 'warn'),
    wait(500),
    line('> TRIANGULATING...', 'dim'),
    bar('  ', 1400, 'warn'),
    wait(300),
    // 2. lock-on (fictional / redacted)
    sfx('breach-alert'),
    flash(),
    blank(),
    line('  LOCATION: ██████████, ██', 'warn'),
    wait(450),
    line('  IP: 203.0.113.███ → [ YOUR NODE ]', 'warn'),
    wait(450),
    line('  COORDINATES LOCKED', 'warn'),
    wait(900),
    // 3. takeover: from here the player's keys are ignored (a one-time notice, focus is never trapped)
    run((host) => host.lockInput(true), 'ignore the player\'s keys while the remote host has the terminal'),
    blank(),
    line('> INITIATING REMOTE TAKEOVER...', 'warn'),
    sfx('system-takeover'),
    rain(0.6),
    wait(800),
    line('[System control transferred to remote host]', 'dim'),
    wait(550),
    line('[Keylogger deployed — PID 6667]', 'dim'),
    wait(550),
    line('[Filesystem mounted read-only]', 'dim'),
    wait(550),
    line('[Session recorded to /dev/null]', 'dim'),
    wait(1100),
    // 4. the remote hand types on the player's prompt (uneven, human)
    blank(),
    cmd('echo "I can see you."', { speed: 95, pause: 600, prompt: REMOTE }),
    line('I can see you.'),
    wait(700),
    line("> you don't type this.", 'dim'),
    wait(1300),
    cmd('cat /etc/shadow', { speed: 80, pause: 500, prompt: REMOTE }),
    gfx('rgb'),
    line('> ACCESS GRANTED', 'warn'),
    wait(1200),
    // 5. severed
    blank(),
    sfx('session-kill'),
    line('CONNECTION SEVERED BY REMOTE HOST.', 'warn'),
    run((host) => host.lockInput(false), 'stop listening for the ignored keys'),
    wait(1200),
    // 6. cascade: everything corrupts and tears away (fx.cascade ends in the cut to black)
    rain(0.9),
    gfx('slice'),
    run((host) => host.cascade(1800), 'corruption cascade, ends in a hard cut to black'),
    // 7. hard cut: all sound stops at once, the HUD goes, about 1.2 s of black silence
    run((host) => host.hardCut(1200), 'stop every sound, remove the HUD, hold the silence'),
  ],
  inputLocked: '[input locked // remote host has control]',
  // 8. the aftermath panel (endings.js showAftermath, after the sequence)
  aftermath: {
    label: 'FSOCIETY00 // GAME OVER',
    title: ['YOU WERE', 'TRACED'],
    status: 'THEY FOUND YOU.',
  },
};
