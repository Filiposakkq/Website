// The developer console's preview stage (phase 7.3): every screen effect played on sample text inside the console,
// not on the game. The game's CSS classes are reused on the stage's own `.screen`, `.fx-layer` and `.noise-layer`,
// so a preview looks exactly like the real effect. The glitches come from fx-screen.js's FX_NAMES / FX_MS: a new
// glitch name shows up here by itself. Inherently full-screen scenes (logo, ghosted stamp, takeover, shutdown) stay
// in the PLAY ANIMATION jumps (js/dev/routes.js SCREEN_PREVIEWS).

import { FX_NAMES, FX_MS } from '../fx-screen.js';
import { scrambleText } from '../util.js';

/** `play(stage, sleep)`: stage = { screen, fx, noise, sample }; sleep(ms) rejects when the preview is stopped. */
const hold = async (element, cls, ms, sleep) => {
  element.classList.add(cls);
  try { await sleep(ms); } finally { element.classList.remove(cls); }
};

export const ANIMATIONS = [
  ...FX_NAMES.map((name) => ({
    id: `gfx-${name}`,
    label: `GLITCH ${name.toUpperCase()}`,
    play: async ({ screen, fx }, sleep) => {
      if (name === 'slice') fx.classList.add('slice');
      try { await hold(screen, `g-${name}`, FX_MS[name], sleep); } finally { fx.classList.remove('slice'); }
    },
  })),
  { id: 'flash', label: 'FLASH', play: ({ fx }, sleep) => hold(fx, 'flash', 180, sleep) },
  { id: 'static', label: 'STATIC BURST', play: ({ noise }, sleep) => hold(noise, 'on', 350, sleep) },
  { id: 'glitch', label: 'GLITCH (TEXT JITTER)', play: ({ screen }, sleep) => hold(screen, 'glitch', 500, sleep) },
  { id: 'warmup', label: 'CRT WARM-UP', play: ({ screen }, sleep) => hold(screen, 'boot-entry', 1050, sleep) },
  {
    id: 'tear', label: 'SCREEN TEAR',
    play: async ({ screen, fx, noise }, sleep) => {
      fx.classList.add('slice');
      noise.classList.add('on');
      try { await hold(screen, 'tearing', 260, sleep); } finally { fx.classList.remove('slice'); noise.classList.remove('on'); }
    },
  },
  {
    id: 'voice', label: 'VOICE INTERFERENCE',
    play: async ({ sample }, sleep) => {
      const line = document.createElement('div');
      line.className = 'voice-arrive';
      line.innerHTML = '<span class="warn">&lt;watcher&gt; </span><span class="warn">he is lying to you.</span>';
      sample.appendChild(line);
      try { await sleep(1400); } finally { line.remove(); }
    },
  },
  {
    id: 'cascade', label: 'TRACED CASCADE',
    play: async ({ screen, fx, noise, sample }, sleep) => {
      const nodes = [];
      const walker = document.createTreeWalker(sample, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) nodes.push([walker.currentNode, walker.currentNode.nodeValue]);
      screen.classList.add('cascading');
      fx.classList.add('cascade');
      noise.classList.add('on');
      try {
        for (let round = 0; round < 20; round++) {
          nodes.forEach(([node, text]) => { node.nodeValue = scrambleText(text, { intensity: 0.1 + round * 0.03 }); });
          await sleep(80);
        }
        screen.style.opacity = '0';
        await sleep(700);
      } finally {
        nodes.forEach(([node, text]) => { node.nodeValue = text; });
        screen.classList.remove('cascading');
        fx.classList.remove('cascade');
        noise.classList.remove('on');
        screen.style.opacity = '';
      }
    },
  },
];
