// The Czech string table of the game (phase 10), loaded only on the Czech page by ../i18n.js. Keys are the English
// text exactly as the code writes it; values are the Czech text. `{name}` placeholders must match the key's. A counted
// phrase (`tn`) has the key `one|other` and an array of three Czech forms (1 / 2-4 / 5+).
//
// ALL OF THE CZECH IS CLAUDE'S DRAFT for the owner to proofread. Conventions (docs/overhaul/phase-10-czech.md):
// commands, paths, voice handles, the boot log and the page source stay English; the voices use "ty"; the player's
// gender is unknown, so no past participle or adjective refers to the player.
//
// The parts are split by area; `validate-story` checks that no key is in two parts, that every key the game uses
// has an entry and that no entry is left over.

import ui from './cs/ui.js';
import story from './cs/story.js';
import level from './cs/level.js';
import board from './cs/board.js';
import hacking from './cs/hacking.js';
import endings from './cs/endings.js';

export const PARTS = { ui, story, level, board, hacking, endings };

export const CS = Object.freeze(Object.assign({}, ...Object.values(PARTS)));
