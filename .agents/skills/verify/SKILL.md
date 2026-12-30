---
name: verify
description: Verify the recipe-book Astro web app locally by launching Astro with secret-safe MicroCMS credentials, checking server health, driving desktop and mobile views in Orca browser, capturing screenshots and accessibility snapshots, detecting console or layout errors, and tearing down only the launched process and tab. Use before reporting visual, routing, Cooklang, taxonomy, or layout changes as complete.
---

# Verify recipe-book

Drive the real `recipe-book` Astro site in Orca's embedded browser, inspect rendered views at desktop and mobile widths, and save proof files outside the git worktree.

All routes are static Astro pages backed by MicroCMS (`recipes`, `categories`, `tags`). Read `.agents/skills/verify/features/README.md` before choosing routes so you cover every mapped entry point for the feature you changed.

## Launch

Install dependencies if `node_modules` is absent in the current worktree.

```sh
npm ci
```

### MicroCMS environment variable handling

`src/lib/microcms.ts` requires both `MICROCMS_SERVICE_DOMAIN` and `MICROCMS_API_KEY`. Child git worktrees normally do not contain the gitignored `.env` or `.env.local` file.

`verify-recipes.sh launch` resolves credentials in this order without printing secret values, without writing `.env` into the worktree, and without committing or logging keys:

1. `MICROCMS_SERVICE_DOMAIN` and `MICROCMS_API_KEY` already set in the shell environment.
2. The file path in `RECIPE_BOOK_ENV_FILE`.
3. `<current-worktree>/.env.local`, then `<current-worktree>/.env`.
4. `<primary-checkout>/.env.local`, then `<primary-checkout>/.env`, discovered from `git rev-parse --git-common-dir` (for example `/Users/homura/git-repos/github.com/homura10059/recipe-book/.env`).

Never run `cat`, `echo`, or `env` on `.env` or `.env.local`, and never copy credential files into a child worktree.

### Start the verification server

Run `verify-recipes.sh launch` with an explicit port and run ID so multiple verification runs stay isolated from each other and from a developer server on port `4321`.

```sh
.agents/skills/verify/scripts/verify-recipes.sh launch \
	--run-id visual-check \
	--port 4329 \
	--mode dev \
	--proof-dir /tmp/recipe-book-verify-proof/visual-check
```

Use `--mode preview` when you want to verify the full production static build (`npm run build` followed by `astro preview`), including sitemap generation and build-time `/rss.xml` output.

Ready means `launch` printed `READY url=http://127.0.0.1:4329 ...`. The script waits until HTTP `GET /` returns `200` and includes `homura's recipe book`, confirming Astro started and MicroCMS responded.

Always pair `launch` with `cleanup`, even when a check fails.

## Doctor

Run `doctor` after `launch` and before any browser drive, or whenever a page looks stale or broken.

```sh
.agents/skills/verify/scripts/verify-recipes.sh doctor --run-id visual-check
```

`doctor` is read-only and checks six conditions:

1. The recorded server PID is alive.
2. The recorded repository root matches the current worktree and reports the `HEAD` SHA.
3. The recorded TCP port is owned by the launched process group.
4. `GET /` returns HTTP `200`, contains `homura's recipe book`, and renders at least one `/recipes/<slug>` link.
5. `orca browser tab list --json` succeeds.
6. Any browser tab opened for this run still exists.

Stop and fix the reported condition if `doctor` exits non-zero. Never drive a server started outside your run.

## Drive

Open one dedicated Orca browser tab for the run. `open` starts console and network capture before your first audit.

```sh
.agents/skills/verify/scripts/verify-recipes.sh open --run-id visual-check --path /
```

Discover live recipe, category, and tag slugs from MicroCMS instead of hardcoding slugs that may change.

```sh
.agents/skills/verify/scripts/verify-recipes.sh discover-routes --run-id visual-check
```

Run `audit` on each route and viewport you need. `audit` resizes the tab (`1440x900` for `desktop`, `390x844 --mobile` for `mobile`), navigates, waits for load, checks DOM geometry and images, verifies internal links when `--check-links` is passed (default cap `--max-links 25`, pass `--max-links 0` for all links), inspects console errors and local network errors triggered by that navigation, and saves proof files.

```sh
.agents/skills/verify/scripts/verify-recipes.sh audit \
	--run-id visual-check \
	--path / \
	--name home \
	--viewport desktop \
	--full-page \
	--check-links
```

For interactive controls, read the run's `page_id` from `/tmp/recipe-book-verify-state/<run-id>/page_id` and drive the tab directly with `orca browser`. Snapshot output prints refs as `ref=e123`; pass them with a leading `@` (`--element @e123`):

```sh
ORCA="${ORCA_CLI_COMMAND:-orca}"
PAGE_ID="$(cat /tmp/recipe-book-verify-state/visual-check/page_id)"
"$ORCA" browser snapshot --page "$PAGE_ID" --interactive --selector header
"$ORCA" browser click --page "$PAGE_ID" --element @e123 --json
.agents/skills/verify/scripts/verify-recipes.sh capture --run-id visual-check --name menu-open
```

Prefer accessible names and stable routes (`メニューを開く`, `About`, `プライバシーポリシー`, `免責事項`, `レシピ`, `Cooklang`, `コピー`, `/`, `/recipes/<slug>`, `/categories/<slug>`, `/tags/<slug>`) over pixel coordinates. See `.agents/skills/verify/features/` for exact feature recipes.

## Evidence

Store all proof files in the run's `--proof-dir` outside the repository (default `/tmp/recipe-book-verify-proof/<run-id>`). Never write screenshots or audit logs into the git worktree.

Each `audit` call writes up to four files:

- `<name>-<viewport>.png`: viewport screenshot in CSS pixels.
- `<name>-<viewport>-full.png`: full-page screenshot when `--full-page` is passed.
- `<name>-<viewport>.aria.txt`: accessibility tree snapshot.
- `<name>-<viewport>-audit.json`: HTTP status, horizontal overflow check, recipe card count, image health, Cooklang tab and ingredient/step counts, console errors, failed local network requests, and broken internal links.

Follow these proof standards:

1. Drive real user routes and controls (`header` brand link, `メニューを開く` dropdown, recipe cards, category and tag badges, `レシピ`/`Cooklang` tabs) when verifying site behavior.
2. Capture both the action and the resulting page state for interactive checks such as opening the header menu or switching to the `Cooklang` tab.
3. Inspect the saved PNG screenshots directly to verify visual rendering, alignment, contrast, and image loading.
4. Check `hasHorizontalOverflow`, `brokenImages`, and `failedLocalRequests` in the audit JSON alongside visible output.
5. Note any external third-party image failure separately from local site errors, and do not hide real console errors.

## Cleanup

Run `cleanup` at the end of every run, including failed runs.

```sh
.agents/skills/verify/scripts/verify-recipes.sh cleanup --run-id visual-check
```

`cleanup` closes only the recorded Orca browser tab, terminates only the recorded server process group (`kill -TERM -- -<pid>`, then `kill -KILL -- -<pid>` if needed), removes `/tmp/recipe-book-verify-state/<run-id>`, and leaves `--proof-dir` untouched.

Never run `pkill astro` or `killall node`, because that can stop unrelated developer processes.

After `cleanup`, confirm three facts:

1. No listener remains on the verification port (`lsof -nP -iTCP:4329 -sTCP:LISTEN` returns nothing).
2. The proof files still exist in `--proof-dir`.
3. `git status --short` shows no `.env`, screenshots, or scratch files in the worktree.

## Helpers

The skill ships one executable helper script at `.agents/skills/verify/scripts/verify-recipes.sh`.

| Subcommand | Purpose | Example |
| --- | --- | --- |
| `launch` | Start isolated Astro server with secret-safe env resolution | `.agents/skills/verify/scripts/verify-recipes.sh launch --run-id r1 --port 4329` |
| `doctor` | Read-only health check for PID, port ownership, CMS data, and Orca browser | `.agents/skills/verify/scripts/verify-recipes.sh doctor --run-id r1` |
| `open` | Open a dedicated Orca browser tab and start console/network capture | `.agents/skills/verify/scripts/verify-recipes.sh open --run-id r1 --path /` |
| `discover-routes` | Query the running server for live recipe, category, and tag URLs | `.agents/skills/verify/scripts/verify-recipes.sh discover-routes --run-id r1` |
| `audit` | Resize, navigate, validate DOM/console/network/links, and write proof files | `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id r1 --path / --name home --viewport desktop --full-page --check-links` |
| `capture` | Save screenshot and accessibility snapshot after manual browser clicks | `.agents/skills/verify/scripts/verify-recipes.sh capture --run-id r1 --name menu-open` |
| `cleanup` | Close only the run tab, stop only the run server group, preserve proof files | `.agents/skills/verify/scripts/verify-recipes.sh cleanup --run-id r1` |

## Pre-push hook

`.githooks/pre-push` runs automated checks before every `git push`:

1. Runs `npm run typecheck` and `npm test`.
2. Allocates a free local port on `127.0.0.1` and a unique run ID under `/tmp/recipe-book-verify-proof/pre-push-<pid>-<timestamp>`.
3. Runs `launch`, `doctor`, `open`, and `discover-routes` via `.agents/skills/verify/scripts/verify-recipes.sh`.
4. Audits `/` (desktop with `--check-links --max-links 10`, plus mobile) and the discovered recipe detail route (desktop with `--check-links`, plus mobile).
5. Runs `cleanup` in a `trap` handler on `EXIT`, `INT`, and `TERM` so the launched Astro server and Orca browser tab always close and temporary `.astro/` files created during the run are cleaned up.

### Enable or re-enable the hook

`npm install` or `npm ci` activates the hook through the `prepare` script in `package.json`. To re-enable it manually in any clone or git worktree, run:

```sh
npm run prepare
```

Or set the git config directly:

```sh
git config core.hooksPath .githooks
```

### Skip or troubleshoot the hook

- CI environments skip automatically when `CI`, `WORKERS_CI`, or `CF_PAGES` is set (to any truthy value other than `0` or `false`).
- Bypass a single push explicitly with `SKIP_VERIFY_HOOK=1 git push`.
- If `orca` is missing or unreachable, `node_modules` is missing, or `MICROCMS_SERVICE_DOMAIN` / `MICROCMS_API_KEY` is absent from the environment and `.env`, the hook prints the cause and the `SKIP_VERIFY_HOOK=1 git push` bypass in one line and exits non-zero.
