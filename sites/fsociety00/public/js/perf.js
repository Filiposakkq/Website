// Adaptive quality (phase 5.6). Sets `body.perf-lite` on weak devices or when frames stay slow; styles.css and
// rain.js read the class (no noise overlay, no backdrop blur, no text glow, half the rain). One-way: once lite,
// the page stays lite until it is reloaded. Never touches anything needed to read the text.

const SLOW_FRAME_MS = 28;  // a window whose average frame time is above this is "slow"
const WINDOW_MS = 2000;    // one sample window
const EVERY_MS = 8000;     // pause between windows after the first
const SLOW_WINDOWS = 2;    // consecutive slow windows before switching to lite

/** True when the device looks weak before a single frame is measured. */
export function looksWeak({ cores, memory, coarse, shortSide }) {
  return (cores > 0 && cores <= 4) || (memory > 0 && memory <= 4) || (coarse && shortSide < 500);
}

/** True when the last `SLOW_WINDOWS` window averages were all slow. */
export function sustainedSlow(averages) {
  return averages.length >= SLOW_WINDOWS && averages.slice(-SLOW_WINDOWS).every((ms) => ms > SLOW_FRAME_MS);
}

/**
 * @param {{ allowOverride: boolean }} options  `?perf=full|lite` is honoured only where developer tools are
 *        (localhost), so a shared link cannot change how the production game looks.
 */
export function startPerfMonitor({ allowOverride }) {
  const lite = () => document.body.classList.add('perf-lite');
  const override = allowOverride ? new URLSearchParams(location.search).get('perf') : null;
  if (override === 'lite') { lite(); return; }
  if (override === 'full') return;
  if (looksWeak({
    cores: navigator.hardwareConcurrency ?? 0,
    memory: navigator.deviceMemory ?? 0,
    coarse: matchMedia('(pointer: coarse)').matches,
    shortSide: Math.min(innerWidth, innerHeight),
  })) { lite(); return; }

  const averages = [];
  const sampleWindow = () => {
    if (document.hidden) { setTimeout(sampleWindow, EVERY_MS); return; } // a background tab says nothing
    let frames = 0;
    let start = 0;
    let last = 0;
    let total = 0;
    const tick = (now) => {
      if (!start) start = now;
      else { frames++; total += Math.min(now - last, 250); } // one stall (a tab switch) must not decide alone
      last = now;
      if (now - start < WINDOW_MS) { requestAnimationFrame(tick); return; }
      averages.push(frames ? total / frames : Infinity);
      if (sustainedSlow(averages)) lite();
      else setTimeout(sampleWindow, EVERY_MS);
    };
    requestAnimationFrame(tick);
  };
  sampleWindow();
}
