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

## Meta, link previews, 404

- `<title>`, description, `canonical` and Open Graph / Twitter tags in `index.html`. The preview image is `og.png` (1200×630), rendered by `node tools/make-og.mjs`; rerun it after changing its text. `og:image` must stay an absolute URL.
- `robots.txt` allows everything and points to `sitemap.xml` (only `/`). It does **not** name `/timea/` on purpose (that would advertise it); `_headers` already sends `X-Robots-Tag: noindex` for it.
- `404.html` is served for unknown paths because `wrangler.jsonc` has `"not_found_handling": "404-page"` (Cloudflare Workers static assets). It uses absolute paths (`/styles.css`) since it can be served at any URL. Unverified on Cloudflare until the preview deploy: open any missing path there.

## Card visuals, accents and case files (2026-12-06)

- **Visuals** (`.work-visual`, `aria-hidden`): Vektra's two Android screenshots (`img/vektra-*.webp`, from `Filiposakkq/Vektra` `docs/images`), Crimson Divinity's 80px icon (`img/crimson-divinity.png`, scaled with `image-rendering: pixelated`), the S.C.A.R. eye (`img/scar-eye.webp`, from `scar-cp2077/docs`). CyberRoguelite (no screenshots in its repo) and The Continuity Bureau (teaser not public yet; its renders are **not** used) get CSS/SVG art. Images were resized to WebP with Playwright (52 KB in all). Visuals are dimmed and scanlined until the card is hovered or focused (an overlay's opacity); the small hover motions live in `@media (prefers-reduced-motion: no-preference)`.
- **Accents** (`data-accent` on the card and on the dialog → `--work-accent`): tokens `--accent-vektra`, `--accent-cyber`, `--accent-cyber-alt`, `--accent-crimson`, `--accent-scar`, `--accent-bureau` in `:root`. Used for edges, dots, glows and borders only; text stays in the text tokens, so contrast does not depend on them.
- **Case files**: each card's OPEN FILE button (`data-file="…"`) clones `<template id="file-…">` into the single `<dialog id="caseFile">` and opens it (`script.js`). Each template has an `h2#caseFileTitle` (only one is in the document at a time). Escape, the × button and a backdrop click close it; focus returns to the button. The facts come from each project's README (boss and mechanic names are named only here, not on the cards).
- **Stats** in the projects heading: `06 PROJECTS / 07 LANGUAGES / 01 RELEASE` (HTML, CSS, JavaScript, TypeScript, C#, GDScript, Redscript; Vektra). Static text: update it with the cards.
- To add a project now: a card with `data-accent` and a visual, an accent token, a `<template id="file-…">`, the counts and stats, and a row in the table above.

## Devlog (`/devlog/`)

`sites/main/public/devlog/index.html`: one page, newest post first, each post an `<article class="post" id="…">` (link to a post with `/devlog/#id`). It loads `/styles.css` with absolute paths. Linked from the main nav (DEVLOG) and under the channel log; listed in `sitemap.xml`. To add a post, copy an `<article>` to the top with a new `id` and date. The first three posts (2026-12-06) are Claude's drafts from the repos' docs (this site's phase 8 and card work, the fsociety00 overhaul summary, Vektra's CHANGELOG 0.4.0), for the owner to approve. English only for now. On phones under 560px the nav hides the "INDEX ONLINE" status so ABOUT / PROJECTS / DEVLOG fit.

## Level 02 teaser

The fsociety00 card's mini terminal (decorative, `aria-hidden`) has a fourth line, `[rx] level_02.enc` with a bar that fills to 61% once and stops (`.terminal-teaser`, `.teaser-bar`, transform and opacity only). The card's description says Level 02 is in the works. Neither says anything about Level 02's story, which is not drafted or approved yet; replace the line when there is something real to tease.
