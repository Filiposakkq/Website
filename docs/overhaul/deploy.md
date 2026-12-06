# Deploying to Cloudflare

Written 2026-10-13. Everything about how the two sites are built and deployed in one place. Items marked **owner to confirm** are settings in the Cloudflare dashboard that are not visible from the repository.

## The two Workers

| Site folder | Worker name (dashboard AND `wrangler.jsonc` `"name"`) | Hostname |
|---|---|---|
| `sites/main` | `filiposakkq` | `filiposakkq.dev` |
| `sites/fsociety00` | `fsociety` | `fsociety.filiposakkq.dev` |

Both are static sites served as Workers static assets (`"assets": { "directory": "./public" }`). There is no build step. The main site also sets `"not_found_handling": "404-page"`, so unknown paths get `sites/main/public/404.html` with status 404 (since phase 8).

## `wrangler.jsonc` rules

```jsonc
{
  "name": "fsociety",            // must equal the Worker name in the dashboard
  "compatibility_date": "2026-10-01",
  "previews": {},                // required by preview builds, may be empty
  "assets": { "directory": "./public" }
}
```

- **`name` must match the dashboard.** If it does not, Workers Builds fail. Never rename a Worker in the config only: a rename creates a new Worker with a new URL.
- **`previews: {}` is required.** Preview builds run `npx wrangler preview`, which fails with `Your Wrangler configuration is missing a previews block` without it. Cloudflare's docs say the block may be empty and that top-level settings stay production settings; they do not state explicitly how an empty block behaves with `wrangler deploy`, so watch the first production build after any change here.

## Builds

- **Production:** a push (merge) to `main` builds and deploys both Workers. **Never push to `main` directly**; merge a reviewed pull request ("Squash and merge", see `merging.md`).
- **Preview:** each pull request branch builds a preview URL. The owner tests the game there, on a phone and on desktop (`owner-test-checklist.md`), before merging.
- **Root directory** of each Cloudflare project: `sites/main` and `sites/fsociety00` (**owner to confirm**). `tools/` and `docs/` are not deployed; Wrangler only publishes `sites/*/public`.
- **Build watch paths** (so a docs-only change does not redeploy everything): **owner to confirm** what is set.

## Manual deploy (rarely needed)

```sh
npx wrangler deploy --config sites/main/wrangler.jsonc
npx wrangler deploy --config sites/fsociety00/wrangler.jsonc
```

## When a build fails

1. Open the Worker in Cloudflare, then Builds, open the failed build and read the log. The first `ERROR` line is usually the cause.
2. Known causes so far:
   - Worker name mismatch (`name` differs from the dashboard name).
   - Missing `previews` block (message quoted above).
3. Fix on the PR branch, push, and let the preview rebuild. Do not change dashboard names to fit a wrong config.

### Known: the main-site check fails on fsociety branches (accepted, 2026-12-03)

One repository builds two Workers, so every pull request gets two checks. On the overhaul branches (#16, #17, #18, #21) **`Workers Builds: filiposakkq` failed** while `Workers Builds: fsociety` passed. Those branches never touch `sites/main`, and the same check passes on `main` and on main-site PRs. The owner accepts this: **on a PR that changes only `sites/fsociety00`, ignore a red `filiposakkq` check**. The `fsociety` check is the one that counts. The cause is unknown (its build link points at a production build, not a preview).

### Known: production did not build every merge (2026-12-03)

Phases 5, 6, 7 and 9 were squash-merged a few minutes apart. Only the first merge (`531964b`, phase 5) got builds (both green). For `094435e`, `fddb4f0` and `9cde29f` no build check appeared, and 5 minutes later production still served phase 5 (`/js/quickbar.js` and `/js/dev/routes.js` were 404). **Check:** in the `fsociety` Worker, open Builds, and if the latest `main` commit was not built, start a build of `main`. The live site is current when `https://fsociety.filiposakkq.dev/js/quickbar.js` loads.

### Main-site PRs get a preview, merges deploy in minutes (2026-12-06)

PR #28 got green `Workers Builds: filiposakkq` and `Workers Builds: fsociety` preview checks. After merging #27 (`aa2b161`) `filiposakkq.dev` served the new page within about 2 minutes.

### Production built the phase 8 merge (2026-12-06)

Merging #23 into `main` (`77e288b`) deployed the main site on its own: about 4.5 minutes later `filiposakkq.dev` served `/cs/`, `/devlog/`, the 404 page, `sitemap.xml` and `og.png`. No build check showed on the merge commit in the GitHub API at the time, so check the live site rather than the commit. The game's production (`fsociety.filiposakkq.dev`) serves phase 9 (`/js/quickbar.js` loads).

## Rollback

See "Rollback" in the master README: Cloudflare dashboard "roll back to previous deployment", or the GitHub "Revert" button on the merged PR. The git tag `pre-overhaul` marks the state before the overhaul began (`git checkout pre-overhaul` to look at it).
