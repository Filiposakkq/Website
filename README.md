# Filiposakkq sites

This repository contains separate static sites for the main personal page and project subdomains. Each site has its own asset root and Wrangler configuration so it can be deployed independently.

## Layout

```text
sites/
  main/
    public/                 # filiposakkq.dev site (Worker `filiposakkq`)
    wrangler.jsonc
  fsociety00/
    public/                 # fsociety.filiposakkq.dev site (Worker `fsociety`)
    wrangler.jsonc
tools/                      # tests and checks (not deployed), see tools/README.md
docs/                       # project docs (not deployed)
```

## Run locally

Run one of these from the repository root:

```sh
py -m http.server 8000 --directory sites/main/public
py -m http.server 8001 --directory sites/fsociety00/public
```

Then open `http://localhost:8000` for the personal page or `http://localhost:8001` for fsociety00. The game needs an HTTP server; ES modules and the mobile source viewer do not work reliably from `file://`. These commands need Python; any static file server works the same way.

## Deploy to Cloudflare Workers

Authenticate with Cloudflare, then deploy each site independently:

```sh
npx wrangler deploy --config sites/main/wrangler.jsonc
npx wrangler deploy --config sites/fsociety00/wrangler.jsonc
```

The `name` field in each `wrangler.jsonc` must be identical to the Worker's name in the Cloudflare dashboard, otherwise Workers Builds fail: `sites/main` is the Worker `filiposakkq` and `sites/fsociety00` is the Worker `fsociety`. Do not rename either without renaming the Worker in the dashboard (a rename creates a new Worker with a new URL). Each config also needs an (empty) `"previews": {}` block: Cloudflare's preview builds run `npx wrangler preview`, which fails without it.

In Cloudflare, attach the main Worker to `filiposakkq.dev` and the `fsociety` Worker to `fsociety.filiposakkq.dev`. Future projects can follow the same pattern: add a folder under `sites/`, give it its own static asset root and Wrangler config, and deploy it to its own hostname.

## Main site (filiposakkq.dev)

A personal index with no build step: `index.html`, `styles.css`, `script.js`.

- **Pages:** `/` (English), `/cs/` (Czech, same content, linked from the header and tied with `hreflang`), `/devlog/` (English posts), and `404.html` for unknown paths (`not_found_handling` in `wrangler.jsonc`).
- **Content:** an intro, an About section that maps each project to what inspired it and what it is built with, the fsociety00 card, four more projects with a case file each (OPEN FILE), and a dated channel log.
- **Link previews:** `og.png` (rendered by `node tools/make-og.mjs`), `robots.txt` and `sitemap.xml`.
- **Checks:** `node tools/main-site.mjs` (accessibility, keyboard, motion, layout and the Czech page) and `bash tools/check-fonts.sh --main`.

How to add a project or a devlog post, and what each part is: [`docs/main-site.md`](docs/main-site.md).

## fsociety00

The terminal game is a static HTML/CSS/JavaScript story and puzzle; it has no build step, no dependencies and no server-side code.

**Flow.** Press `[ INITIALIZE SYSTEM ]` (audio may only start after that tap or click). A BIOS and boot run, then an incoming transmission, then the trust choice: tap or type `1` (unknown) or `2` (watcher). Each route has its own note or log and its own action. Level 01 is a shell: find the three parts of the key in the page itself and type `unlock <key>`. Three wrong keys lock you out; the story ends after Level 01.

- **Skip:** hold the lower-right HOLD TO SKIP control for 3 seconds to skip the BIOS, and once more to skip the story intro.
- **Trace:** a countdown of 8 minutes; 5 minutes after the trust choice; 2 minutes after sdb9 opens. Each `hint` costs 30 seconds. It keeps counting in a background tab. When it runs out you are TRACED: game over, then REBOOT SYSTEM restarts without reloading the page. Reloading the page starts over at the launch screen (progress is not saved).
- **Commands:** `help` lists what is available right now. Puzzle: `ls`, `cat <file>`, `hint`, `trace --status`, `source` and `source <file>`, `unlock <key>`, `board`; the route actions `verify relay` or `isolate watcher`; the evidence commands `scan`, `intercept`, `dump <file>`, `decrypt <id>`, `connect <id> <id>`; and a few system ones (`whoami`, `pwd`, `ps`, `uname -a`, `clear`, …). ↑ and ↓ walk the command history.
- **Source viewer:** `source <file>` (`index.html`, `styles.css`, `js/source.js`) opens a pager over the real page source with line numbers and light syntax colors. A key part stays blacked out until you have found that part the normal way (`cat page/...`). Margin notes marked `[!]` add records to the case file. Leave with `q`, Esc or [CLOSE].
- **Case file:** the CASE FILE button (or `board`) opens the evidence board: an evidence list, a network map, the intercept log, the trace path and a small command line of its own. On the map, drag to pan, wheel or pinch to zoom, and select a node to inspect it; with a keyboard, arrows pan, `+`/`-` zoom and `Home` fits. Evidence you have not secured can be lost as the trace closes in. On a phone the board shows one panel at a time with tabs.
- **Phones:** a quick-action bar of command chips sits above the on-screen keyboard (`cat ▸` offers the files, `unlock` only types `unlock ` since the key must be typed). Every control is at least 44 px. Phones and low-end devices start in a lighter graphics mode (on developer hosts `?perf=full` or `?perf=lite` overrides it).
- **Accessibility:** the terminal output is a labelled log and screen readers hear the story through announcements, dialogs are native modal dialogs, everything works with the keyboard, and `prefers-reduced-motion` is respected (the story then appears at once). An axe-core audit (`tools/a11y.mjs`) reports no WCAG 2.1 A/AA violations on any screen. Without Web Audio or with the voice clip blocked, the game plays silently.
- **Czech:** `/cs/` is the same game in Czech (an EN / CZ link on both launch screens, `hreflang`). Commands stay English. The text comes from `js/i18n/cs.js` through `t()`, keyed by the English text; `validate-story` checks that every text has a Czech entry.
- During Level 01, `unlock elliot` briefly shows an original hooded silhouette in the background.
- **Developers:** on `localhost` and on Cloudflare preview hosts (`*.workers.dev`) a `DEV` tab (Shift+Alt+D) jumps to scenes, previews effects and sounds, and inspects state. It never loads on the production hostnames. It is a testing convenience, not authentication. Test tools (smoke test, audits) live in [`tools/`](tools/README.md) and are not deployed.

## Overhaul documentation

A phased improvement plan (bug fixes, accessibility, audio, story engine, evidence board, animations, TRACED game over, developer panel, main site, mobile extras) is documented in [`docs/overhaul/README.md`](docs/overhaul/README.md). Each phase has its own file so it can be handed to a developer or an AI assistant independently. All phases (1–9 and 4b) are merged as of 2026-12-06; what changed is in [`CHANGELOG.md`](CHANGELOG.md), and the code as it is now is described in [`docs/state/`](docs/state/README.md).
