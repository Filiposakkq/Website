// The developer console's sound preview (phase 7.4): every cue from the audio registry (`audio.list()`), grouped by
// category, the audio scenes (beds) with what is playing now, and a preview gain that only affects these buttons
// (the game has no master volume and this does not add one). Built from the registries, so new cues appear by
// themselves and no unknown name is ever played.

import { SCENES } from '../audio/patches.js';

/**
 * @param {ReturnType<typeof import('../audio.js').createAudioController>} audio
 * @param {(tag: string, className?: string, text?: string) => HTMLElement} el
 */
export function buildSoundSection(audio, el) {
  const section = el('section', 'developer-group developer-sounds');
  const nowPlaying = el('p', 'developer-stage-status');
  nowPlaying.setAttribute('aria-live', 'polite');
  const showScene = () => { nowPlaying.textContent = `NOW PLAYING: ${audio.scene()}`; };
  showScene();

  const gainLabel = el('label', 'developer-toggle');
  const gain = el('input');
  gain.type = 'range';
  gain.min = '0';
  gain.max = '1.5';
  gain.step = '0.05';
  gain.value = '1';
  gain.className = 'developer-gain';
  const gainValue = el('span', '', 'PREVIEW GAIN 1.00 (these buttons only)');
  gain.addEventListener('input', () => { gainValue.textContent = `PREVIEW GAIN ${Number(gain.value).toFixed(2)} (these buttons only)`; });
  gainLabel.append(gain, gainValue);

  const scenes = el('div', 'developer-chips');
  for (const name of Object.keys(SCENES)) {
    const chip = el('button', 'developer-chip', `SCENE ${name.toUpperCase()}`);
    chip.type = 'button';
    chip.dataset.scene = name;
    chip.addEventListener('click', async () => {
      await audio.unlock(); // a click is the gesture the browser wants
      audio.setScene(name);
      showScene();
    });
    scenes.appendChild(chip);
  }

  const groups = new Map();
  for (const entry of audio.list().filter((item) => item.kind === 'cue' || item.kind === 'alias')) {
    const category = entry.category ?? 'other';
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(entry);
  }
  const cueLists = [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([category, entries]) => {
    const details = el('details', 'developer-cues');
    details.appendChild(el('summary', '', `${category.toUpperCase()} (${entries.length})`));
    const chips = el('div', 'developer-chips');
    for (const entry of entries) {
      const chip = el('button', 'developer-chip', entry.name);
      chip.type = 'button';
      chip.dataset.cue = entry.name;
      chip.title = entry.description ?? '';
      chip.addEventListener('click', async () => {
        await audio.unlock();
        // reactive cues (the trace tick) read secondsLeft: preview them at a tense 30 s
        audio.play(entry.name, { gain: Number(gain.value), secondsLeft: 30 });
      });
      chips.appendChild(chip);
    }
    details.appendChild(chips);
    return details;
  });

  section.append(el('h3', 'developer-group-title', 'SOUND'), nowPlaying, gainLabel, scenes, ...cueLists);
  return { section, refresh: showScene };
}
