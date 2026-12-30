# Category and tag filtering

Category pages (`/categories/<slug>`) and tag pages (`/tags/<slug>`) filter published recipes by taxonomy term and render them in the shared recipe grid, while `/rss.xml` exposes the site's RSS feed.

## Sub-features

- `category-listing` renders `/categories/<slug>` with the category name in `<h1>` and a `RecipeGrid` of recipes assigned to that category.
- `tag-listing` renders `/tags/<slug>` with the tag name in `<h1>` and a `RecipeGrid` of recipes tagged with that term.
- `taxonomy-cross-nav` allows moving from a recipe detail page's category or tag badge to its filtered grid and back to another recipe.
- `rss-feed` serves valid RSS XML at `/rss.xml` listing published recipes with titles and links.

## How to get to it (user POV)

- Choose a tag badge on any recipe card on `/` or on a recipe detail page to open `/tags/<slug>`.
- Choose the category badge on a recipe detail page to open `/categories/<slug>`.
- Open `/categories/<slug>`, `/tags/<slug>`, or `/rss.xml` directly.

## Driving it with verify-recipes

Preconditions:

- `verify-recipes.sh doctor --run-id <id>` prints `DOCTOR OK`.
- A dedicated browser tab is open via `verify-recipes.sh open --run-id <id> --path /`.
- `CATEGORY_PATH` and `TAG_PATH` are discovered from `verify-recipes.sh discover-routes --run-id <id>` (`firstCategory` and `firstTag`).

- **Audit category page at desktop and mobile widths.** Run `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path "$CATEGORY_PATH" --name category --viewport desktop --check-links` and `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path "$CATEGORY_PATH" --name category --viewport mobile`. Both outputs report `"ok": true`, `"horizontalOverflow": false`, and a non-null `"h1"` matching the category name.
- **Audit tag page at desktop and mobile widths.** Run `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path "$TAG_PATH" --name tag --viewport desktop --check-links` and `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path "$TAG_PATH" --name tag --viewport mobile`. Both outputs report `"ok": true`, `"horizontalOverflow": false`, and a non-null `"h1"` matching the tag name.
- **Verify RSS endpoint.** Run `curl -fsS "$(cat /tmp/recipe-book-verify-state/<id>/base_url)/rss.xml" | head -n 20` and confirm HTTP `200`, `<rss`, and `<title>homura's recipe book</title>`.

## Gotchas

- `recipe-book` has no `/categories` or `/tags` index page; requesting `/categories` or `/tags` without a slug returns HTTP `404`. Always discover concrete slugs via `verify-recipes.sh discover-routes`.
- On `/`, recipe cards display the category name as plain text, not a link; category links (`/categories/<slug>`) appear on `/recipes/<slug>` detail pages.
