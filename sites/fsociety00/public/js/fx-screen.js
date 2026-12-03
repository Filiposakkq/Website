// Screen effects: the glitches, flashes, noise, blackout, corruption and the remote wipe. They are pure presentation:
// while the player is skipping or motion is reduced most of them return at once (`isSkipping() || motionReduced()`),
// and every pause goes through the current pace/session, so an abort ends them. Created once per page.

import { rand, scrambleText } from './util.js';

export const FX_NAMES = ['rgb', 'slice', 'roll', 'invert', 'zoom'];
/** How long each `gfx` glitch lasts (ms); the developer preview stage plays them for the same time. */
export const FX_MS = { rgb: 420, slice: 460, roll: 580, invert: 460, zoom: 460 };

/**
 * @param {object} deps
 * @param {HTMLElement} deps.out        #output
 * @param {HTMLElement} deps.screen     #screen
 * @param {{ play: (cue: string, params?: object) => void }} deps.audio
 * @param {() => ReturnType<typeof import('./pace.js').createPace>} deps.getPace
 * @param {() => boolean} deps.motionReduced
 * @param {(opacity: number, immediate?: boolean) => void} deps.setRain
 */
export function createScreenFx({ out, screen, audio, getPace, motionReduced, setRain }) {
  const isSkipping = () => getPace().isSkipping();
  const sleep = (ms) => getPace().sleep(ms);
  const wait = (ms) => getPace().wait(ms);

  // One fixed overlay for flash() and the slice tear bands (styles.css .fx-layer); a class shows it, nothing runs otherwise.
  const fxEl = document.createElement('div');
  fxEl.id = 'fx';
  fxEl.className = 'fx-layer';
  fxEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fxEl);

  async function glitch() {
    if (isSkipping() || motionReduced()) return;
    audio.play('static');
    screen.classList.add('glitch');
    await sleep(500);
    screen.classList.remove('glitch');
  }

  async function blackout(ms = 1400) {
    if (motionReduced()) {
      out.innerHTML = '';
      window.scrollTo(0, 0);
      return;
    }
    // Scene change (phase 5.3): a short screen tear with tear bands and static, then the cut to black.
    const tear = isSkipping() ? 0 : Math.min(260, ms * 0.2);
    if (tear) {
      screen.classList.add('tearing');
      fxEl.classList.add('slice');
      noiseEl.classList.add('on');
      await wait(tear);
    }
    screen.style.opacity = '0';
    screen.classList.remove('tearing');
    fxEl.classList.remove('slice');
    noiseEl.classList.remove('on');
    await wait(ms * 0.78 - tear);
    out.innerHTML = '';
    window.scrollTo(0, 0);
    screen.style.opacity = '1';
  }

  async function flash() {
    if (isSkipping() || motionReduced()) return;
    audio.play('static');
    fxEl.classList.add('flash');
    await sleep(180);
    fxEl.classList.remove('flash');
  }

  // ---------- glitch effects: each one looks different ----------

  async function gfx(name) {
    if (isSkipping() || motionReduced()) return;
    audio.play(`glitch-${name}`);
    const cls = 'g-' + name;
    screen.classList.add(cls);
    if (name === 'slice') fxEl.classList.add('slice');
    await sleep(FX_MS[name]);
    screen.classList.remove(cls);
    fxEl.classList.remove('slice');
  }

  // Noise like a lost signal.
  const noiseEl = document.createElement('div');
  noiseEl.id = 'noise';
  noiseEl.className = 'noise-layer';
  noiseEl.setAttribute('aria-hidden', 'true');
  (function makeNoise() {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const x = c.getContext('2d');
    const img = x.createImageData(96, 96);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rand(0, 255);
      img.data[i] = 0;
      img.data[i + 1] = v;
      img.data[i + 2] = Math.floor(v * 0.4);
      img.data[i + 3] = rand(60, 255);
    }
    x.putImageData(img, 0, 0);
    noiseEl.style.backgroundImage = `url(${c.toDataURL()})`;
    document.body.appendChild(noiseEl);
  })();

  async function staticBurst(ms = 350) {
    if (isSkipping() || motionReduced()) return;
    audio.play('static');
    noiseEl.classList.add('on');
    await sleep(ms);
    noiseEl.classList.remove('on');
  }

  function textNodes() {
    const walker = document.createTreeWalker(out, NodeFilter.SHOW_TEXT);
    const nodes = [];
    const orig = [];
    while (walker.nextNode()) {
      nodes.push(walker.currentNode);
      orig.push(walker.currentNode.nodeValue);
    }
    return { nodes, orig };
  }

  // Data corruption: random characters all over the screen are destroyed for a moment.
  async function corrupt(rounds = 6) {
    if (isSkipping() || motionReduced()) return;
    audio.play('corrupt');
    const { nodes, orig } = textNodes();
    for (let r = 0; r < rounds; r++) {
      nodes.forEach((n, i) => {
        n.nodeValue = scrambleText(orig[i], { intensity: 0.18 });
      });
      await wait(70);
    }
    nodes.forEach((n, i) => { n.nodeValue = orig[i]; });
  }

  /**
   * Game-over corruption cascade (phase 5.5; phase 6 composes the TRACED sequence from it): the text decays faster
   * and faster while the picture slips and corrupted bands pour down, then a hard cut to black. It leaves `#screen`
   * black (opacity 0) for the caller's aftermath panel; the text itself is restored. Reduced motion or skipping:
   * just the cut.
   */
  async function cascade(ms = 1600) {
    if (isSkipping() || motionReduced()) {
      screen.style.opacity = '0';
      return;
    }
    audio.play('corrupt');
    const { nodes, orig } = textNodes();
    screen.classList.add('cascading');
    fxEl.classList.add('cascade');
    noiseEl.classList.add('on');
    const rounds = Math.max(1, Math.round(ms / 80));
    for (let r = 0; r < rounds; r++) {
      const intensity = 0.1 + 0.6 * (r / rounds);
      nodes.forEach((n, i) => { n.nodeValue = scrambleText(orig[i], { intensity }); });
      await wait(ms / rounds);
    }
    screen.style.opacity = '0'; // the hard cut
    nodes.forEach((n, i) => { n.nodeValue = orig[i]; });
    screen.classList.remove('cascading');
    fxEl.classList.remove('cascade');
    noiseEl.classList.remove('on');
  }

  // The dramatic glitch for "hello, friend.": the text breaks, noise, slice, roll, strobe.
  async function glitchHello(el) {
    if (motionReduced()) return;
    const orig = el.textContent;
    const scr = () => scrambleText(orig, { intensity: 0.42, eligible: (ch) => /[a-z]/i.test(ch) });
    for (let i = 0; i < 4; i++) {
      el.textContent = scr();
      await wait(55);
      el.textContent = orig;
      await wait(55);
    }
    await gfx('rgb');
    await staticBurst(180);
    await gfx('slice');
    el.textContent = orig;
  }


  // Remote wipe: the text turns red, decays into noise and is swallowed line by line.
  async function wipe(els) {
    if (!motionReduced()) setRain(0.7);
    els.forEach((element, index) => {
      element.classList.add('purging');
      element.style.setProperty('--purge-delay', `${Math.min(index, 6) * 20}ms`);
    });
    if (!motionReduced()) {
      await sleep(520);
    }
    els.forEach((element) => element.remove());
    setRain(0.22);
  }


  /** Removes the classes and the noise overlay a run may have left behind when it was cut short. */
  function reset() {
    screen.classList.remove('glitch', 'flash', 'g-rgb', 'g-slice', 'g-roll', 'g-invert', 'g-zoom', 'tearing', 'cascading');
    noiseEl.classList.remove('on');
    fxEl.classList.remove('flash', 'slice', 'cascade');
  }

  return { glitch, blackout, flash, gfx, staticBurst, corrupt, cascade, glitchHello, wipe, reset };
}
