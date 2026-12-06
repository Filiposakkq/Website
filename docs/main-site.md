# Main site (filiposakkq.dev)

Valid on `main` at `77e288b` (phase 8 and its follow-ups #24 and #25, merged 2026-12-06; live on `filiposakkq.dev`, checked the same day: `/`, `/cs/`, `/devlog/`, the 404 page, `sitemap.xml` and `og.png` respond). All copy is Claude's draft from the project READMEs, still to be proofread by the owner.

`sites/main/public`: one page in two languages (`index.html`, Czech `cs/index.html`; shared `styles.css`, `script.js`), plus `devlog/` and `404.html`, no build step. Deployed as the Worker `filiposakkq`. The hidden `/timea/` page has its own styles and is not described here.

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

Not on the site (owner decision 2026-12-06): **Being-A-DIK-CZ** and **Lexo / Aside**. **The Continuity Bureau** had a card until 2026-12-06; the owner discontinued the project (its teaser came out), so the card, its case file, its accent token and its VHS art were removed. CyberRoguelite has no screenshots (owner, 2026-12-06), so its card keeps the CSS/SVG skyline.

To add a project: copy a `<li class="work-card">` (in **both** `index.html` and `cs/index.html`), number it, update the counts in the nav (`PROJECTS 05`) and the heading (`05 PROJECTS`), and add a row above. The last card spans the full row when the count is odd.

All card texts are Claude's drafts from the READMEs, for the owner to approve.

## About section

Since 2026-12-06 (owner: "rework the tables"), the About section has no boxes. Under the heading, a three-paragraph bio (`<div class="about-bio">`, written from the owner's answers on 2026-12-06: young, self-taught, from Czechia, what they build; quality assurance; gaming, chess, shows and the many unfinished side experiments; pentesting was dropped as outdated), then:

- **"Where my projects come from"** (`<section class="origins">`): one row per project (`<li class="origin" data-accent="…">`), with three steps: what inspired it (Mr. Robot, Chess.com, Cyberpunk 2077 twice, Terraria: Calamity), what it is built with (HTML/CSS/JavaScript, TypeScript, GDScript, Redscript, C#) and the project, which links to its card (`#project-fsociety00`, `#project-vektra`, …; the cards carry these ids). A wire in the project's accent joins the steps; it draws in once when the section is revealed (`transform` only) and is simply there with reduced motion. Phones get a vertical path. Screen readers hear each row as one sentence ("Mr. Robot, built with HTML, CSS, JavaScript, became fsociety00"; hidden connector words). The lead keeps the owner's "about 80%" from the old inspiration card.
- **"What I write in"** (`<section class="stack">`): a ranked bar chart (`<ol class="lang-chart">`), one row per language with its share of the code, a bar (one hue, scaled to the largest; grows once on reveal, `transform` only, static with reduced motion) and the projects on this site that use it (dots in the same accents as the map; "not on this site" when none). Rows: Python 25%, JavaScript 17%, Rust 16%, TypeScript 8%, HTML 8%, C# 6%, Redscript 6%, GDScript 5%, Vue 5%, CSS 3%, Lua 1%. A note under it names the shaders (HLSL, GDShader) and scripts (PowerShell, Batch, Shell), too small to chart.
  - Data: GitHub's language stats (`gh api repos/Filiposakkq/<repo>/languages`, bytes per language) summed over all seven of the owner's repositories on 2026-12-06, including the ones not on the site (owner request; their names are not shown). Shares are of the eleven charted languages and add up to 100. Each `li` carries `--v` (bytes / Python's bytes) and `--i` (row index, for the stagger).
  - To refresh: `node tools/langs.mjs` (needs `gh` logged in as the owner; see `tools/README.md`). It rewrites the rows, the note and the stat on both pages; the numbers in this paragraph are as of 2026-12-06. `tools/main-site.mjs` checks that the shares add up to 100 and that the stat equals the number of rows.
- Under the chart, label / value rows (`<dl class="also-list">`): **Learning next** Luau, **Speaking** English and Czech with a link to the other language.
- The owner's motto in both languages (the Czech half marked `lang="cs"`).
- Removed: the toolkit chips and their note (review item 16 was about their `aria-pressed`; they no longer exist), the EN/CZ phrase switcher (the site has a real Czech page now) and the 80% card.
- To add a project: add an `origin` row on both pages (and an accent and `--d` delay in `styles.css` if it is a new accent).

## Channel log

`<section class="updates">`: a few dated lines, newest first (`<time datetime="YYYY-MM">`). Keep it to about four lines; drop the oldest when adding one. The first four (2026-12-06) come from: the phase 5–9 merges (fsociety00, 2026-12-03), Crimson Divinity `build.txt` 0.10.15 (repo updated 2026-12-03), the CyberRoguelite README (three districts; repo updated 2026-11-16), Vektra release v0.4.0 (2026-11-03).

The "On the horizon" card (a *Person of Interest*-inspired idea) was removed on 2026-12-06 (owner: no longer planned), with its CSS (`.next-project*`).

## Meta, link previews, 404

- `<title>`, description, `canonical` and Open Graph / Twitter tags in `index.html`. The preview image is `og.png` (1200×630), rendered by `node tools/make-og.mjs`; rerun it after changing its text. `og:image` must stay an absolute URL.
- `robots.txt` allows everything and points to `sitemap.xml` (`/`, `/cs/`, `/devlog/`). It does **not** name `/timea/` on purpose (that would advertise it); `_headers` already sends `X-Robots-Tag: noindex` for it.
- `404.html` is served for unknown paths because `wrangler.jsonc` has `"not_found_handling": "404-page"` (Cloudflare Workers static assets). It uses absolute paths (`/styles.css`) since it can be served at any URL. Unverified on Cloudflare until the preview deploy: open any missing path there.

## Card visuals, accents and case files (2026-12-06)

- **Visuals** (`.work-visual`, `aria-hidden`): Vektra's two Android screenshots (`img/vektra-*.webp`, from `Filiposakkq/Vektra` `docs/images`), Crimson Divinity's 80px icon (`img/crimson-divinity.png`, scaled with `image-rendering: pixelated`), the S.C.A.R. eye (`img/scar-eye.webp`, from `scar-cp2077/docs`). CyberRoguelite (no screenshots exist) gets CSS/SVG art. Images were resized to WebP with Playwright (52 KB in all). Visuals are dimmed and scanlined until the card is hovered or focused (an overlay's opacity); the small hover motions live in `@media (prefers-reduced-motion: no-preference)`.
- **Accents** (`data-accent` on the card and on the dialog → `--work-accent`): tokens `--accent-vektra`, `--accent-cyber`, `--accent-cyber-alt`, `--accent-crimson`, `--accent-scar` in `:root`. Used for edges, dots, glows and borders only; text stays in the text tokens, so contrast does not depend on them.
- **Case files**: each card's OPEN FILE button (`data-file="…"`) clones `<template id="file-…">` into the single `<dialog id="caseFile">` and opens it (`script.js`). Each template has an `h2#caseFileTitle` (only one is in the document at a time). Escape, the × button and a backdrop click close it; focus returns to the button. The facts come from each project's README (boss and mechanic names are named only here, not on the cards).
- **Stats** in the projects heading: `05 PROJECTS / 11 LANGUAGES / 01 RELEASE` (the rows of the language chart in the About section; `tools/main-site.mjs` checks that the number matches it; the release is Vektra). Static text: update it with the cards.
- To add a project now: a card with `data-accent` and a visual, an accent token, a `<template id="file-…">`, the counts and stats, and a row in the table above. Do it on both language pages (the check compares them).

## Devlog (`/devlog/`)

`sites/main/public/devlog/index.html`: one page, newest post first, each post an `<article class="post" id="…">` (link to a post with `/devlog/#id`). It loads `/styles.css` with absolute paths. Linked from the main nav (DEVLOG) and under the channel log; listed in `sitemap.xml`. To add a post, copy an `<article>` to the top with a new `id` and date. The first three posts (2026-12-06) are Claude's drafts from the repos' docs (this site's phase 8 and card work, the fsociety00 overhaul summary, Vektra's CHANGELOG 0.4.0), for the owner to approve. English only for now. On phones under 560px the nav hides the "INDEX ONLINE" status so ABOUT / PROJECTS / DEVLOG and the language link fit (checked at 360px).

## Level 02 teaser

The fsociety00 card's mini terminal (decorative, `aria-hidden`) has a fourth line, `[rx] level_02.enc` with a bar that fills to 61% once and stops (`.terminal-teaser`, `.teaser-bar`, transform and opacity only). The card's description says Level 02 is in the works. Neither says anything about Level 02's story, which is not drafted or approved yet; replace the line when there is something real to tease.

## Czech version (`/cs/`)

- `sites/main/public/cs/index.html` is a full translation of the English page with the same structure: the same cards, `data-file` / `data-accent` values, template ids, origins rows and log lines (`tools/main-site.mjs` fails if the counts or ids drift). It uses absolute paths (`/styles.css`, `/script.js`, `/img/…`).
- `<html lang="cs">`, canonical `https://filiposakkq.dev/cs/`, `og:locale cs_CZ`. Both pages carry `hreflang` alternates (`en` → `/`, `cs` → `/cs/`, `x-default` → `/`). The header has a small language link (`.lang-switch`: CZ on the English page, EN on the Czech one).
- `script.js` picks its strings by `document.documentElement.lang` (`strings.en` / `strings.cs`: the rotating "lately into" lines and the Discord copy messages). Add a key to both when adding a string.
- The fsociety00 card opens the game's own Czech page, `https://fsociety.filiposakkq.dev/cs/` (`hreflang="cs"`; fsociety00 phase 10), the English card the English game; `main-site.mjs` checks both.
- Left in English on purpose: project and boss names, the decorative `aria-hidden` labels on the visuals and the fsociety00 mini terminal (they mirror the English game), and the devlog (linked as "PŘEČÍST DEVLOG V ANGLIČTINĚ", `hreflang="en"`). The `og.png` image text is English.
- The project rule "UI text is English" is about fsociety00; this page exists because the owner asked for a Czech version (2026-12-06). The Czech text is Claude's translation, **for the owner (a native speaker) to proofread**. The pages are not detected or redirected by browser language: visitors pick with the link.
