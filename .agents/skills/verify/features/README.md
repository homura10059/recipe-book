# recipe-book verification map

This directory is the maintained verification map for user-facing behavior in `recipe-book`. Read this index before running checks, then follow the feature file that matches your change.

## Baseline preconditions

- Install dependencies with `npm ci` when `node_modules` is absent.
- Launch an isolated Astro server with `.agents/skills/verify/scripts/verify-recipes.sh launch --run-id <id> --port 4329 --proof-dir /tmp/recipe-book-verify-proof/<id>`.
- Provide `MICROCMS_SERVICE_DOMAIN` and `MICROCMS_API_KEY` through the environment, `RECIPE_BOOK_ENV_FILE`, `<worktree>/.env`, or `<primary-checkout>/.env`. Never print or copy secrets into the worktree.
- Run `.agents/skills/verify/scripts/verify-recipes.sh doctor --run-id <id>` and require `DOCTOR OK`.
- Open a dedicated browser tab with `.agents/skills/verify/scripts/verify-recipes.sh open --run-id <id> --path /`.
- Never drive a server or browser tab that another process owns.

## Driving conventions

- Start each feature check from the baseline state unless its preconditions state otherwise.
- Discover live recipe, category, and tag slugs with `verify-recipes.sh discover-routes --run-id <id>` rather than guessing slugs.
- Use accessible names and route paths (`メニューを開く`, `About`, `プライバシーポリシー`, `免責事項`, `レシピ`, `Cooklang`, `コピー`, `/recipes/<slug>`, `/categories/<slug>`, `/tags/<slug>`) instead of pixel coordinates.
- Run lifecycle and audit checks through `.agents/skills/verify/scripts/verify-recipes.sh` and interactive clicks through `orca browser --page <page_id>`.
- Always run `verify-recipes.sh cleanup --run-id <id>` after the run. Cleanup removes runtime state and never deletes proof files in `--proof-dir`.

## Proof and skip reporting

- Save proof files only under `--proof-dir` outside the git worktree.
- Include the viewport PNG screenshot, accessibility snapshot (`.aria.txt`), and audit JSON (`-audit.json`) for each audited route and viewport.
- Capture both before-action and after-action state for interactive controls such as the header dropdown menu and `レシピ`/`Cooklang` tabs.
- Record the feature ID, route, and viewport with each artifact.
- Report any unreachable path with the attempted command and the unmet precondition. Do not claim a skipped path passed through a different route.

## Feature entry contract

Each feature file starts with an H1 title and one summary paragraph, followed by four H2 sections in this exact order:

1. `Sub-features` lists short IDs with one line per user-visible behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with verify-recipes` starts with `Preconditions:` and pairs each action with an exact command and observable result.
4. `Gotchas` lists known traps that can invalidate or slow down a verification run.

Keep internal implementation details out of feature files. Name only user routes, accessible labels, commands, and observable proof.

## Features

- [Home page and recipe grid](./home-and-recipe-grid.md) covers `/`, responsive recipe cards, thumbnails, category labels, tag badges, updated timestamps, and card navigation.
- [Recipe detail and Cooklang view](./recipe-detail-and-cooklang.md) covers `/recipes/<slug>`, hero image or fallback, metadata, `Ingredients` and `Steps` view, `Cooklang` source tab, and copy button.
- [Category and tag filtering](./category-and-tag-filtering.md) covers `/categories/<slug>`, `/tags/<slug>`, filtered recipe grids, and `/rss.xml`.
- [Navigation and static pages](./navigation-and-static-pages.md) covers the global header, `メニューを開く` dropdown menu, `/about`, `/privacy-policy`, `/disclaimer`, and desktop/mobile layout checks.
