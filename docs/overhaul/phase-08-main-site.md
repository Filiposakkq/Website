# Phase 8 — Main site improvements

Read [`README.md`](README.md) first.

- **Branch:** `overhaul/phase-8-main-site`
- **Depends on:** nothing. **Independent** of every other phase and can be done at any time, in parallel with any of them (it touches only `sites/main/`)
- **Review items covered:** 16, 19, 22, 23 (+ main-site parts of plan section 8)
- **Plan section:** 8 (Main site improvements)
- **Touches:** `sites/main/public/{index.html,styles.css,script.js}` only. Do **not** touch `sites/fsociety00`
- **Status:** merged 2026-12-06 (PR #23, merge commit `77e288b`, with the stacked follow-ups #24 and #25). The "Current state" below is the **baseline** before the phase; the site as it is now is described in [`../main-site.md`](../main-site.md)

## Goal

Make the personal site (`filiposakkq.dev`) accessible, consistent and smooth, without redesigning it. Visual identity (dark, red/pink accent) stays.

## Current state (baseline `8ea680b`)

- `index.html` (182 lines): header with wordmark and nav, `intro`, `about` (toolkit chips, language switcher, inspiration card, contact links), `projects` (a card linking to the fsociety00 site), site note, footer, and a native `<dialog class="easter-egg">`.
- `script.js` (222 lines), `styles.css` (946 lines) with a `:root` token block that already contains `--background --surface --border --text --muted --dim --accent --mono` plus a **partial** tonal scale (`--text-primary --text-secondary --text-tertiary --text-quaternary --text-muted-alt --surface-light --surface-mid --border-light --border-mid --accent-soft --accent-deep --success`). About **23 distinct hex values** remain in the stylesheet.
- `prefers-reduced-motion` is already handled in `styles.css` (one block near the end) and `script.js` reads `matchMedia('(prefers-reduced-motion: reduce)')`.
- Breakpoints: `900px`, `780px`, `760px`, `560px`, `360px`.

## Status of each review/plan item at the baseline — verify, then fix or close

| Item | Claim | What was found | Action |
|---|---|---|---|
| 16 | Tool chips never update `aria-pressed` | `index.html` chips have `aria-pressed="false"` and `script.js` toggles `aria-pressed` together with `.is-selected` | **Looks fixed.** Verify in the browser with the accessibility tree; close if correct. Also check the language switcher and that `aria-controls="toolkitNote"` points to an element with `aria-live="polite"` |
| 19 | Unthrottled `pointermove`, forced reflows | `script.js` keeps cached bounds (`cardBounds`) refreshed on enter/resize and writes inside `requestAnimationFrame` | **Looks fixed.** Verify: no `getBoundingClientRect()` inside `pointermove`, coalesced writes, nothing runs on touch devices that lack hover; close if correct |
| 22 | 35+ hardcoded colors | Token scale partly done; ~23 distinct hex values remain | **Finish consolidation** (below) |
| 23 | Same `.about-details` rule at 4 breakpoints | Current file declares `grid-template-columns: 1fr` once (780px); other breakpoints change `gap`/other properties | Verify that no breakpoint repeats an identical declaration already in force at a wider breakpoint; remove genuine duplicates only |
| plan | Compounding reveal-item transforms | `.js-enhanced .reveal-item` animates `opacity` + `transform: translateY` with `transition-delay: calc(var(--reveal-index) * 70ms)` | Check for nested reveal items (a child of a reveal item that is also a reveal item) which compound transform and delay; flatten so each element reveals once |
| plan | `prefers-reduced-motion` support | Present | Verify it covers *every* animation/transition added since (reveal, card tilt, easter egg), including `scroll-behavior: smooth` |
| plan | `aria-label` on divs | `.language-switcher` is `div role="group" aria-label=…` (fine, it has a role). `section aria-label` is fine | Audit for any `aria-label` on elements with no role/semantics (`div`/`span`) and replace with semantic markup or `aria-labelledby` pointing to a visible heading |
| plan | External link indicator | `target="_blank"` links use `rel="noreferrer"` with no visual or accessible hint | Add `rel="noopener noreferrer"`, a small external-link icon (CSS or inline SVG, `aria-hidden`) and visually hidden text `(opens in a new tab)` |

## Contrast (real problems found)

Measured with the WCAG formula on the dark background `#10090c`:

| Token | Value | Contrast | AA body (4.5:1) |
|---|---|---|---|
| `--dim` | `#657570` | **4.06** | fails |
| `--text-muted-alt` | `#72575c` | **3.03** | fails |
| `--accent-deep` | `#9d7378` | 4.84 | passes |
| `--muted` | `#96a49f` | 7.60 | passes |

- [ ] Run `node tools/contrast.mjs` (created in phase 1; if phase 1 is not merged, write the 15-line formula inline) on **every foreground/background pair actually used** (text over cards, borders for UI components need 3:1, focus rings 3:1). Fix failures by lightening the token, not by shrinking usage. Large text (≥ 24px or 19px bold) needs 3:1.
- [ ] Do not fail things that are decorative (purely decorative text can be exempt; say so in the notes).

## Tasks

- [ ] **Colors → semantic tokens.** Replace the remaining raw hex values with tokens: define a tiered scale `--text-primary`, `--text-secondary`, `--text-muted`, `--text-dim` (keep existing names where they are already used and alias if needed, do not leave two competing names for the same value), plus surface/border/accent tiers. Every hex must live only in the `:root` block. Goal: `grep -oE '#[0-9a-fA-F]{3,6}' styles.css` outside `:root` returns nothing (rgba values may stay when they derive from a token; prefer `color-mix(in srgb, var(--accent) 16%, transparent)` where supported with a fallback).
- [ ] **A11y pass:** items in the table above; visible `:focus-visible` outlines on all interactive elements with ≥ 3:1 contrast; skip link works and is the first focusable element (the baseline `<main id="main">` and the wordmark link suggest one; verify it exists); landmarks (`header`, `nav`, `main`, `footer`) unique and labeled; headings in order (`h1` → `h2` …); the easter-egg `<dialog>`: focus moves in on open and returns on close, `Escape` works, it has an accessible name (it already has `aria-labelledby`/`aria-describedby`; verify the ids exist).
- [ ] **Language switcher:** it swaps a phrase between English and Czech; ensure the changed phrase has `lang="cs"` on the Czech text and is announced politely (`aria-live` region).
- [ ] **Performance:** confirm no layout reads in pointer handlers; the reveal `IntersectionObserver` is disconnected after items reveal; no `will-change` left on; images/SVG sized to avoid layout shift. Run Lighthouse if available offline (`npx lighthouse` needs network access to fetch the package; if unavailable, measure manually with Chromium tracing) and record the numbers.
- [ ] **Redundant CSS:** remove duplicated breakpoint declarations (after verification), dead rules (check with Chromium's CSS coverage via Playwright: `page.coverage.startCSSCoverage()`), and merge repeated media-query blocks where it does not change cascade order.
- [ ] **Reveal transforms:** fix compounding transforms as described. Keep the stagger.
- [ ] **Project card link:** the card links to `https://fsociety.filiposakkq.dev/` while the repository README says the game is deployed at `fsociety00.filiposakkq.dev`. **Decided 2026-10-13:** the correct hostname is `fsociety.filiposakkq.dev` (Worker `fsociety`), so the link is right. Only check that the visible link text and aria-label (which say fsociety00) are consistent with it, and keep the name `fsociety00` where it means the game itself.
- [ ] Optional (the plan says "consider"): a rotating project-card visual with a tiny live terminal preview. Do **not** build it unless the owner asks.

## Out of scope

Redesign, copy rewrites, new pages, anything under `sites/fsociety00`.

## Verification

- [ ] `python3 -m http.server 8000 --directory sites/main/public`, then Playwright: no console errors; keyboard-only run through the whole page (skip link, nav, chips toggle with Space/Enter, language switch, contact links, project card, easter egg open/close with focus return).
- [ ] Accessibility tree snapshot (`page.accessibility.snapshot()` or `locator.ariaSnapshot()`) shows pressed states, labels and the dialog correctly. If `axe-core` can be installed from npm in the environment, run it and record violations (target: zero serious/critical).
- [ ] Contrast table re-run: all pairs pass.
- [ ] Screenshots at 360, 390, 768 and 1280 px, before/after: **no visual regression** except intended fixes (attach to the PR).
- [ ] Reduced motion: no transforms/transitions.

## Done when

All table rows are verified-and-closed or fixed, hex values live only in `:root`, contrast passes, the external links are indicated, and there is no visual regression.

## Checkpoint log

Commit and push after **every row** (see "Checkpoints" in the master README). Update the row (status `todo` / `in progress` / `done` / `wip` / `skipped`, short commit hash, one line of notes) in the same push. Add rows if you split a step. A Claude resuming this phase continues at the first row that is not `done`.

| Step | Status | Commit | Notes |
|---|---|---|---|
| 8.1 Verify and close items 16, 19, 23 | done | `6f748d5` | 16 and 19 closed (verified by `tools/main-site.mjs`); 23: no repeated declaration in force; one near-duplicate (`.about` `1fr` at 900px) goes in 8.6 |
| 8.2 Colors to semantic tokens | done | `e85a7b7` | all hex in `:root`; text tokens renamed by role, values unchanged; 5 new tokens for the loose hex |
| 8.3 Contrast fixes | done | `e85a7b7` | `--text-dim` #657570 → #72837d (4.06 → 4.93); `--text-faint` decorative only |
| 8.4 A11y pass + external-link indicators | done | `7dfc3be` | landmarks fixed (header/footer were inside main), label-in-name, `lang="cs"`, GitHub link rel + text; axe clean |
| 8.5 Performance + reveal transforms | done | `73fc6b2` | reveal items lose their extra entry animations; reveal is a `backwards` animation (fixes the dead card hover lift); reduced motion: no delays, no smooth scroll, no hover movement; 32/32 |
| 8.6 Redundant CSS cleanup | done | `368b63c` | no dead rules (coverage); 4 no-op declarations removed; screenshots byte-identical to 8.5 |
| 8.8 Fonts to the 11px minimum (owner request 2026-12-06) | done | `910d35a` | 25 sizes raised to 0.6875rem; `check-fonts.sh --main` passes |
| 8.7 Project card link (owner decision) | done | `368b63c` | link `fsociety.filiposakkq.dev` kept (decided 2026-10-13); the card is named by its visible text "fsociety00", so text and name agree |
| Follow-ups (owner requests, PR #24): projects grid, toolkit, channel log, link previews, 404, card visuals, case files | done | `a6aae43` … `26a70b6` | see `docs/main-site.md` |
| Follow-ups (owner requests, PR #25): devlog, Level 02 teaser, Czech `/cs/`, Bureau and "On the horizon" removed | done | `1a8101d` … `623ecd2` | `tools/main-site.mjs` 49/49 |

## Implementation notes

_(Keep a **Resume point** block first. It is advisory and goes stale, so write it at the **start of every session** after re-deriving the state from the code, and again if you stop early: branch + head commit, `last green commit`, step in progress, anything broken or half-edited, failing tests, next command. Mark the previous block `(historical)`. Then append here)_

### Resume point (2026-12-06, after 8.1) (historical)

- Branch `overhaul/phase-8-main-site` from `main` `0388bc9`, in the worktree `E:\Website\.claude\worktrees\phase-8` (the main checkout `E:\Website` is used by another chat on `timea-ch2`, which only touches `sites/main/public/timea/`; phase 8 does **not** touch `timea/`).
- 8.1 done. Next: 8.2 (colors to tokens) and 8.3 (contrast). Check with `node tools/main-site.mjs` (see `tools/README.md`); env: `export PATH="/e/node:$PATH" PLAYWRIGHT_MODULE_PATH=/e/Vektra/node_modules`.

### 8.1 verify items 16, 19, 23 (done)

New dev tool `tools/main-site.mjs` (Playwright + axe-core, like `a11y.mjs`). Baseline run on `main` `0388bc9`: 21/30 checks pass. The before screenshots are kept locally, not committed.

- **16 closed.** Enter and Space on a tool chip set `aria-pressed="true"` on that chip only; `aria-controls="toolkitNote"` points to a `p` with `aria-live="polite"` that gets the tool text. The language cards toggle `aria-pressed` too (their missing `lang="cs"` is 8.4).
- **19 closed.** `script.js` reads `getBoundingClientRect()` only on `pointerenter`, `resize` and `scroll`; 20 `pointermove` events made 0 layout reads and the writes are coalesced in one `requestAnimationFrame`. On touch-only devices the pointer events fire only during a touch, so nothing runs while idle.
- **23 closed.** `.about-details` is declared at 900px (`1.1fr 0.9fr`), 780px (`1fr`), 760px (`gap: 23px`) and 560px (`gap: 16px`): each changes a value in force, none repeats it. Only near-duplicate found: `.about { grid-template-columns: 1fr }` at 900px when the base is already one column (`minmax(0, 1fr)`); removed in 8.6.
- Baseline failures, each owned by a later row: axe `label-content-name-mismatch` on `.wordmark` and `.project-card` (8.4); Czech phrase without `lang` (8.4); the GitHub link has `rel="noreferrer"` only and says "opens in new tab" (8.4); reveal items inside the CSS-animated `.about`, and reveal items that also run their own `reveal-up` animation (8.5); reduced motion keeps `scroll-behavior: smooth`, delayed entry animations still run and hover still moves chips by 2px (8.5).

### Resume point (2026-12-06, after 8.3) (historical)

- Same branch and worktree. 8.1–8.3 done. Next: 8.4 (a11y: axe label-in-name on `.wordmark` and `.project-card`, `lang="cs"`, external link). `node tools/main-site.mjs` passes 21/30; the 9 failures belong to 8.4 and 8.5.

### 8.2 colors to semantic tokens, 8.3 contrast (done)

- `grep -noE '#[0-9a-fA-F]{3,6}' styles.css` finds hex only inside `:root` (the `theme-color` meta in `index.html` keeps its hex: HTML cannot read a CSS variable). `rgba()` values stay where they are tints of a token (`rgba(255, 70, 82, …)` is `--accent`); converting ~60 of them to `color-mix()` would double the lines for fallbacks with no visible gain.
- Renamed by role, **values unchanged** (several were named for borders or surfaces but only ever color text): `--muted` → `--text-muted`, `--dim` → `--text-dim`, `--surface-light` → `--text-soft`, `--surface-mid` → `--text-body`, `--border-light` → `--text-quiet`, `--border-mid` → `--text-label`, `--text-muted-alt` → `--text-faint`. New: `--text-bright` (#fff), `--surface-raised` (#140b0f, dialog), `--accent-ember` (#45151b), `--warning` (#ffd28b), `--signal-gold` (#e8c67c). No two names share a value. Nothing outside `sites/main/public/styles.css` used the old names (`timea/` has its own styles).
- Contrast, measured with `tools/contrast.mjs` on the page and on each card surface composited over it (detail block #240f14, selected chip #431018, active language card #260d12, hovered contact card #2f0e15, inspiration #170d11, project card #0f161b, dialog #140b0f): every text token is ≥ 4.5:1 on every surface **except** `--text-dim` (4.06 on the page, 3.27 on the chip) and `--text-faint` (3.03). `--text-dim` (footer text, nav count, project count) is now #72837d: 4.93 on the page, ≥ 4.56 on every card. `--text-faint` colors only the decorative `/` and `///` separators: exempt, left as is. `--accent-deep` (4.84) is used once, in the `aria-hidden` terminal picture on a darker fill. Large-text and focus-ring pairs: the accent (#ff4652) is 4.71–5.86 on every surface, above 3:1.
- Visual change: only the dim gray text is a little lighter.

### Resume point (2026-12-06, after 8.4) (historical)

- Same branch and worktree. 8.1–8.4 done. Next: 8.5 (reveal transforms, reduced motion, performance). `node tools/main-site.mjs`: axe clean; the remaining failures are the reveal and reduced-motion checks (8.5).

### 8.4 accessibility pass (done)

- **Landmarks:** `<header class="site-header">` and `<footer>` were *inside* `<main>`, so the page had no banner or contentinfo landmark. The layout wrapper is now `<div class="page" id="top">` (same class, same flex layout) holding the header, a new `<main id="main">` around the sections, and the footer. The skip link still targets `#main` (now the content after the header); the wordmark and BACK TO TOP go to `#top`. The sections inside `<main>` were not re-indented (smaller diff).
- **Label in name (axe `label-content-name-mismatch`, serious):** the wordmark's `aria-label="Filiposakkq home"` did not contain its visible text "F."; now the visible "F." is `aria-hidden` and a `sr-only` span names the link "Filiposakkq, back to top" (the `.wordmark span` color rule became the existing `.period` class so the wrapper span does not turn red). The project card's `aria-label` did not match its visible text; it was removed, so the card is named by its own text (index, name, description, tags, OPEN PROJECT). `aria-labelledby` to the name alone still failed the rule.
- **Language switcher:** the phrase `<p>` carries `lang="en"`, and the script sets `lang` from the card's new `data-lang` (`cs` for Czech) when it swaps the text. It was already `aria-live="polite"`.
- **External link:** the only `target="_blank"` link (GitHub) now has `rel="noopener noreferrer"` and the hidden text " (opens in a new tab)"; its visible `VIEW ↗` is the icon (already `aria-hidden`). The project card opens in the same tab.
- Verified, no change needed: every link and button shows a focus outline (`:focus-visible` accent outline, 4.71–5.86:1, or the browser default); the skip link is the first tab stop; headings go h1 → h2 → h3; no `aria-label` on a role-less `div`/`span`; the easter-egg `<dialog>` (`showModal`) takes focus, closes on Escape and returns focus, and its `aria-labelledby`/`aria-describedby` ids exist.
- Not changed (would be a redesign): tool chips are ~30 px tall and the dialog's close button is 34 px, below the 44 px project target but above WCAG 2.2's 24 px minimum.

### Resume point (2026-12-06, after 8.5) (historical)

- Same branch and worktree. 8.1–8.5 done; `node tools/main-site.mjs` 32/32 (twice). Next: 8.6 (redundant CSS: the `.about` `1fr` at 900px, CSS coverage), then 8.7 and the PR.

### 8.5 performance and reveal transforms (done)

- **Compounding transforms:** `.about` ran a CSS `reveal-up` entry animation while six of its children were scroll-reveal items (transform and delay stacked), and `.section-heading`, `.project-card` and `.site-note` each had both their own `reveal-up` animation and the scroll reveal. Those four CSS entry animations are removed; each element now reveals once, with the same stagger (70 ms per item in a batch). The above-the-fold entries (header, intro copy, signal art) and the footer keep theirs (none of them is or contains a reveal item).
- **Card hover lift was dead on `main`:** `.project-card:hover { transform: translateY(-4px) }` lost to the card's `reveal-up` animation (`fill: both`) and to `.js-enhanced .reveal-item.is-visible { transform: translateY(0) }` (higher specificity); the computed transform on hover was `translateY(0)` (checked on `main`'s files). The reveal is now `animation: reveal-up … backwards` on `.is-visible` (and `opacity: 0` before it): once it ends it no longer sets `transform` or `transition`, so the lift and the card's own transitions work. The reveal easing is one curve for opacity and transform (was `ease` for opacity): not visibly different.
- **Reduced motion:** the old block shortened durations but kept `animation-delay`, so with `fill: both` the header, intro and footer stayed invisible for up to 800 ms, and hover still moved chips and cards by 2–4 px with a 0.01 ms transition; `scroll-behavior: smooth` stayed on. Now: delays are 0, `scroll-behavior: auto`, and the hover/selected/focus transforms (and the explore link's `gap` grow) are off; colors and borders still change. Infinite loops (pulse, orbits, cursor) already ran once and stopped.
- **Performance:** the reveal `IntersectionObserver` now also `disconnect()`s when every item has revealed (it already `unobserve`d each one). No `will-change` anywhere. No images; the two inline SVG icons are sized by CSS (21 px in a 38 px box). Cumulative layout shift < 0.1 in the check (Chromium). Lighthouse was not run: `npx lighthouse` would download a package (not asked for); the Playwright checks above cover the plan's specific performance points.
- `tools/main-site.mjs` scrolled with the page's smooth scrolling, so its reveal check was flaky; it now scrolls with `behavior: 'instant'`. New checks: card hover lift, CLS.

### Resume point (2026-12-06, all rows done) (historical)

- Every row is done; `node tools/main-site.mjs` 32/32. Pull request opened from `overhaul/phase-8-main-site` (not merged). Left for the owner: the preview check on phone and desktop, and the open question below (fonts under 11px).

### 8.6 redundant CSS, 8.7 project card link (done)

- Chromium CSS coverage over 8 widths (320–1280, both motion settings) with hover, focus, chip/language clicks and the dialog: no rule is unused apart from states the run could not reach (skip-link focus, muted-chip hover, copy success, which needs clipboard permission). No dead rules removed.
- Removed four declarations that did nothing: `.about { grid-template-columns: 1fr }` at 900px (the base is already one column, `minmax(0, 1fr)`; item 23's near-duplicate), `.skill-list li { padding: 0 }` (the list items have no padding), `.signal-core { padding: 0 }` (a `div`) and `font: 0.68rem var(--mono)` in `.contact-heading .contact-label` (same as the `.contact-label` rule). Each breakpoint already has one media block; the 780px and 760px blocks were not merged (that would move the one-column switch of `.about-details`). Screenshots at 360/390/768/1280 are byte-identical before and after 8.6.
- 8.7: the card links to `https://fsociety.filiposakkq.dev/` (correct, decided 2026-10-13). Since 8.4 the card has no `aria-label`; its name is its visible text, which says "fsociety00" (the game's name), so text and name cannot drift apart.
- **Visual regression check** (`main` vs this branch, motion on, after every reveal finished, infinite loops frozen, the rotating interest hidden): same page height at 360/390/768/1280, about 2,000 differing pixels per width, all in the `--text-dim` text (nav count, intro index, project count, footer). Screenshots taken in reduced motion on `main` are not a fair baseline: there the footer and sections were still invisible mid-delay (the 8.5 bug).
- **Resolved in 8.8 (owner: raise them):** the main site had 25 font sizes below the 11px project minimum (0.52–0.68rem mono labels, ~8–11px; the smallest are in `aria-hidden` art). The phase did not ask for it and raising them changes the look; `tools/check-fonts.sh` only covers the game. Say if they should go to 11px.

### 8.8 fonts to 11px (done, owner request 2026-12-06)

- `CLAUDE.md` sets an 11px minimum for the whole repository; the main site had 25 rem sizes from 0.52 to 0.68rem (8.3–10.9px at its 16px root). All are now `0.6875rem` (11px). The "%" after the big 80 (`0.52em` of a ≥ 45px number, ~23px) becomes `max(11px, 0.52em)` so the checker can read it; it renders the same.
- At 360px the mini terminal's title wrapped onto two lines; its top and bottom lines get `letter-spacing: 0.04em` at that width only. Checked by screenshot: the signal art at 700px, the nav and the inspiration card at 360px fit.
- `tools/check-fonts.sh --main` checks the main site with a 16px root floor (the game keeps its 18px floor). `node tools/main-site.mjs` 32/32.

### Czech version `/cs/` (2026-12-06, owner request "6-8", branch `site/czech-devlog`)

- New `sites/main/public/cs/index.html` (full translation, same structure), `hreflang` alternates on both pages, a CZ / EN link in the header, `/cs/` in `sitemap.xml`, `script.js` strings picked by `<html lang>`. Details and what stays English: `docs/main-site.md` "Czech version".
- `node tools/main-site.mjs --shots=…` 49/49 (6 new checks for `/cs/` + 3 overflow widths); `check-fonts.sh --main` passes. Header with the language link fits at 360 px (checked by screenshot). The Czech text is unverified by a native speaker until the owner reads it.

### Owner answers (2026-12-06)

- Being-A-DIK-CZ and Lexo / Aside stay off the site. No CyberRoguelite screenshots exist; its CSS art stays.
- The Continuity Bureau is discontinued: its card and case file are removed from both language pages (with its CSS: accent token, VHS art, `vhs-jitter`, `.redacted`); counts are now 05 projects. The case-file check expects 4 files. The *Person of Interest* "On the horizon" card is removed too (owner: not planned), with its CSS and its entry in the reveal list.

### Resume point (2026-12-06, phase merged)

- #23 (phase 8), #24 (projects grid, toolkit, channel log, link previews, 404) and #25 (devlog, Level 02 teaser, `/cs/`, Bureau and "On the horizon" removed) are merged to `main` (merge commit `77e288b`), at the owner's request, with merge commits (not squash; see `merging.md`, "Stacked pull requests"). `node tools/main-site.mjs` 49/49 on the merged code.
- Left for the owner: proofread the Czech text and the devlog posts; check production (`/`, `/cs/`, `/devlog/`, a missing path → 404 page, a shared link's preview). Production built the merge on its own: about 4.5 minutes later `filiposakkq.dev` served `/cs/`, `/devlog/`, the 404 page, `sitemap.xml` and `og.png` (checked 2026-12-06).
