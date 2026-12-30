# Home page and recipe grid

The home page at `/` displays all published MicroCMS recipes in a responsive card grid so visitors can scan thumbnails, categories, titles, tags, and update dates, then open a recipe or filter by tag.

## Sub-features

- `home-recipe-grid` renders recipe cards in 3 columns at desktop width (`1440x900`) and 1 column at mobile width (`390x844`).
- `home-card-media` displays each recipe's `aspect-video` thumbnail image or a `No image` placeholder box.
- `home-card-metadata` shows the category name, recipe title, tag badges (when present), and Japanese update date (`更新: YYYY/M/D`).
- `home-card-navigation` opens `/recipes/<slug>` when a visitor chooses a recipe card and `/tags/<slug>` when a visitor chooses a tag badge.

## How to get to it (user POV)

- Open `/` directly.
- Choose the `homura's recipe book` brand link in the top-left of the header from any page.

## Driving it with verify-recipes

Preconditions:

- `verify-recipes.sh doctor --run-id <id>` prints `DOCTOR OK`.
- A dedicated browser tab is open via `verify-recipes.sh open --run-id <id> --path /`.
- `PAGE_ID` is loaded from `/tmp/recipe-book-verify-state/<id>/page_id`.

- **Audit desktop home page.** Run `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path / --name home --viewport desktop --full-page --check-links`. Output reports `"ok": true`, `"horizontalOverflow": false`, `"recipeCards"` >= 1, and `"brokenLinks": 0`.
- **Audit mobile home page.** Run `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path / --name home --viewport mobile --full-page`. Output reports `"ok": true` and `"horizontalOverflow": false`.
- **Navigate from a recipe card.** Run `orca browser snapshot --page "$PAGE_ID" --interactive --selector main`, click a recipe link with `orca browser click --page "$PAGE_ID" --element <recipe-link-ref> --json`, then wait with `orca browser wait --page "$PAGE_ID" --url /recipes/ --json` and save proof with `.agents/skills/verify/scripts/verify-recipes.sh capture --run-id <id> --name home-to-recipe`. The URL changes to `/recipes/<slug>` and the accessibility snapshot shows the recipe heading.

## Gotchas

- The home page renders recipe titles as `<h2>` inside cards and has no `<h1>` element; `"h1": null` in `home-*-audit.json` is expected.
- `RecipeCard` nests `<TagBadge>` (`<a>`) links inside the outer card `<a href="/recipes/<slug>">`. Browsers split the outer anchor into multiple links (including an empty link before the tag) and leave the `更新: ...` paragraph outside any anchor; click the card thumbnail or `<h2>` heading ref when navigating to a recipe.
- External `i.imgur.com` thumbnails (for example `卵焼き` at `https://i.imgur.com/gBkThkC.jpeg`) currently return HTTP `403` when requested with a local `Referer: http://127.0.0.1:...` header because `<img>` does not set `referrerpolicy="no-referrer"`. These appear in `brokenImages` in audit JSON while local requests remain clean (`failedLocalRequests: 0`).
