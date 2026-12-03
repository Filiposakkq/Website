// The ways a run can end badly: the text and timing of the shutdown sequence (`gameOver`) and of the watcher's
// takeover (`abort` on the watcher route). The DOM work is in ../endings.js. Reasons, as the code passes them:
// 'TRACE COMPLETE' (the clock ran out), 'LOCKED OUT' (three wrong keys), 'SESSION COMPROMISED' (abort),
// 'DEVELOPER SHUTDOWN TEST' (developer panel only). 'TRACE COMPLETE' plays the TRACED sequence (traced.js); every other reason uses `closed`.
// Cues: shutdown, shutdown-stage, power-cut, intrusion, signal, disconnect.

export const GAME_OVER = {
  closed: {
    cue: 'shutdown',
    statusLine: 'REMOTE SESSION CLOSED',
    kicker: 'LOCAL DISPLAY // POWER DOWN',
    title: ['CLOSING', 'SESSION'],
    stepMs: 760,
    phases: [
      ['FLUSHING LOCAL STATE', 'ACTIVE SESSION DETACHED'],
      ['CLOSING REMOTE CHANNEL', 'TRACE HANDLE RELEASED'],
      ['CLEARING DISPLAY BUFFER', 'LOCAL CONSOLE SUSPENDED'],
      ['DISPLAY POWER CUT', 'LOCAL CONSOLE DISCONNECTED'],
    ],
  },
  powerDownLine: 'POWERING DOWN DISPLAY...',
  // The game-over panel per reason (endings.js showAftermath; 'TRACE COMPLETE' uses TRACED.aftermath in traced.js).
  panels: {
    'LOCKED OUT': { label: 'FSOCIETY00 // GAME OVER', title: ['LOCKED', 'OUT'], status: 'THREE WRONG KEYS. SDB9 SEALED ITSELF.' },
    'SESSION COMPROMISED': { label: 'FSOCIETY00 // GAME OVER', title: ['SESSION', 'COMPROMISED'], status: 'THE WATCHER CLOSED YOUR SHELL.' },
    default: { label: 'FSOCIETY00 // EMERGENCY SHUTDOWN', title: ['SESSION', 'TERMINATED'], status: 'REMOTE SESSION CLOSED /// LOCAL DISPLAY OFFLINE' },
  },
};

export const TAKEOVER = {
  kicker: 'REMOTE OPERATOR // SESSION CONTROL',
  title: ['ACCESS', 'REVOKED'],
  stageMs: 1050,
  stages: [
    'REMOTE CONSOLE // OPERATOR VERIFIED',
    'GUEST SHELL // ACCESS REVOKED',
    'TRACE REQUEST // EVENT LOGGED',
    'SESSION CHANNEL // CLOSED',
  ],
  afterLines: ['[WATCHER] your shell has been closed.', '[WATCHER] you should have stayed out.'],
};
