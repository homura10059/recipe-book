# Recipe detail and Cooklang view

A recipe detail page at `/recipes/<slug>` presents the recipe hero thumbnail, title, category and tag badges, Cooklang metadata, structured ingredients and steps, and a toggleable raw Cooklang source panel with copy support.

## Sub-features

- `recipe-hero` displays the recipe thumbnail (`aspect-video`) or a `No image` placeholder.
- `recipe-header-meta` renders the recipe `<h1>`, category badge link (`/categories/<slug>`), tag badge links (`/tags/<slug>`), and optional Cooklang key-value metadata (`<dl>`).
- `recipe-ingredients-steps` renders the default `レシピ` tab (`aria-selected="true"`) with `Ingredients` quantities/names and numbered `Steps` with highlighted ingredients, cookware, and timers.
- `recipe-cooklang-tab` switches to the `Cooklang` tab when clicked, revealing the raw Cooklang `<pre>` source and hiding the rendered ingredients/steps panel.
- `recipe-copy-source` exposes the `コピー` button inside the `Cooklang` panel to copy the raw Cooklang source text.

## How to get to it (user POV)

- Choose any recipe card on `/`, `/categories/<slug>`, or `/tags/<slug>`.
- Open `/recipes/<slug>` directly using a slug from `verify-recipes.sh discover-routes`.

## Driving it with verify-recipes

Preconditions:

- `verify-recipes.sh doctor --run-id <id>` prints `DOCTOR OK`.
- A dedicated browser tab is open via `verify-recipes.sh open --run-id <id> --path /`.
- `RECIPE_PATH` is discovered from `verify-recipes.sh discover-routes --run-id <id>` (`cooklangRecipe` or `latestRecipe`).
- `PAGE_ID` is loaded from `/tmp/recipe-book-verify-state/<id>/page_id`.

- **Audit desktop recipe detail.** Run `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path "$RECIPE_PATH" --name recipe-detail --viewport desktop --full-page --check-links`. Output reports `"ok": true`, `"horizontalOverflow": false`, `"hasCooklangTabs": true`, `"brokenLinks": 0`, and non-zero `"ingredients"` or `"steps"`.
- **Audit mobile recipe detail.** Run `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path "$RECIPE_PATH" --name recipe-detail --viewport mobile --full-page`. Output reports `"ok": true` and `"horizontalOverflow": false`.
- **Switch to the Cooklang source tab.** Run `orca browser snapshot --page "$PAGE_ID" --interactive --selector main`, click the `Cooklang` tab button with `orca browser click --page "$PAGE_ID" --element <cooklang-tab-ref> --json`, and save proof with `.agents/skills/verify/scripts/verify-recipes.sh capture --run-id <id> --name recipe-cooklang-tab`. The accessibility snapshot shows `Cooklang` selected, the raw Cooklang source visible, and the `コピー` button available.
- **Return to the rendered recipe tab.** Click the `レシピ` tab button with `orca browser click --page "$PAGE_ID" --element <recipe-tab-ref> --json` and verify the `Ingredients` and `Steps` sections are visible again via `orca browser snapshot --page "$PAGE_ID" --selector main`.

## Gotchas

- `RecipeTabs` renders only when the parsed Cooklang body produces at least one ingredient or step. Use `cooklangRecipe` from `discover-routes` when testing tab switching.
- Clicking the `コピー` button invokes `navigator.clipboard.writeText(...)`, which may require clipboard permission or secure context on non-localhost origins; `http://127.0.0.1` is treated as a secure context in Chromium-based engines, while headless or restricted profiles may reject clipboard writes.
- Recipe pages with remote images hosted on domains outside `astro.config.mjs` `image.domains` (`images.microcms-assets.io`, `imagedelivery.net`) fall back to plain `<img>` tags rather than Astro `/_image` optimization. External `i.imgur.com` images return HTTP `403` with a local `Referer` header because `<img>` omits `referrerpolicy="no-referrer"`, so `brokenImages` reports them while local network checks pass.
- In MicroCMS entries written with `{quantity}{unit}` syntax (for example `@水{3}{大さじ}` instead of `@水{3%大さじ}`), `IngredientList` currently displays only the quantity and ingredient name without the unit.
- When switching to the `Cooklang` tab, `aria-selected="true"` and `[data-panel="source"]` update to show the raw Cooklang `<pre>` and `コピー` button, while the active mustard tab underline/color (`border-mustard text-mustard`) can remain visually on `レシピ`; confirm active tab state via the accessibility snapshot (`tab "Cooklang" [selected]`) alongside the screenshot.
