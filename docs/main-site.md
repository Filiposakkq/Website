# Main site (filiposakkq.dev)

`sites/main/public`: one page (`index.html`, `styles.css`, `script.js`), no build step. Deployed as the Worker `filiposakkq`. The hidden `/timea/` page has its own styles and is not described here.

Checks: `node tools/main-site.mjs` (accessibility, keyboard, motion, layout) and `bash tools/check-fonts.sh --main` (11px minimum). See `tools/README.md`.

## Projects section

The fsociety00 card is the featured one (a link to the game). The other projects are cards in `<ul class="work-grid">`. A card links somewhere **only when there is something public to open** (a release, a live page); private repositories get a status and no link. Status dot classes: `is-released` (green), `is-building` (gold), `is-early` (grey).

| # | Project | Source of the facts (2026-12-06) | Link |
|---|---|---|---|
| 01 | fsociety00 | this repo | the game, `fsociety.filiposakkq.dev` |
| 02 | Vektra | public repo `Filiposakkq/Vektra`, README and release v0.4.0 (2026-11-03) | latest release |
| 03 | CyberRoguelite | private repo `Filiposakkq/CyberRoguelite` README (milestone M3, 3 districts) | none (private) |
| 04 | Crimson Divinity | private repo `Filiposakkq/CrimsonDivinity` README, `build.txt` version 0.10.15 | none (private) |
| 05 | S.C.A.R. & the FERAL Deck | private repo `Filiposakkq/scar-cp2077` README (early development) | none (private) |
| 06 | The Continuity Bureau | local notes `E:\ContinuityBureau` (`Home.md`; teaser in production, no channel yet) | none (not public yet) |

Left off on purpose (owner to decide): **Being-A-DIK-CZ** (a localization of an adult visual novel) and **Lexo / Aside** (its README says the repository is only temporarily public and has a paid Pro part).

To add a project: copy a `<li class="work-card">`, number it, update the counts in the nav (`PROJECTS 06`) and the heading (`06 / PROJECTS`), and add a row above. The last card spans the full row when the count is odd.

All card texts are Claude's drafts from the READMEs, for the owner to approve.

## Toolkit

Three groups of chips (each chip fills the note under them): **Building with** HTML, CSS, JavaScript, TypeScript (Vektra); **Games & mods** C# (tModLoader), GDScript (Godot), Redscript (Cyberpunk 2077); **Exploring** Python, Lua / Luau. The new chips come from the languages of the repositories above. Lua / Luau has no repository; it stays because the owner wrote it.

## Channel log

`<section class="updates">`: a few dated lines, newest first (`<time datetime="YYYY-MM">`). Keep it to about four lines; drop the oldest when adding one. The first four (2026-12-06) come from: the phase 5–9 merges (fsociety00, 2026-12-03), Crimson Divinity `build.txt` 0.10.15 (repo updated 2026-12-03), the CyberRoguelite README (three districts; repo updated 2026-11-16), Vektra release v0.4.0 (2026-11-03).

The "On the horizon" card (a *Person of Interest*-inspired idea) is unchanged: the owner has to say whether it is still planned.
