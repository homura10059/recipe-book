# Navigation and static pages

The global header and static information pages let visitors return home, open and dismiss the dropdown menu at both desktop and mobile widths, and read the About, Privacy Policy, and Disclaimer pages without horizontal overflow.

## Sub-features

- `header-brand-home` links `homura's recipe book` to `/` on every page.
- `header-menu-toggle` opens and closes the dropdown menu via the `メニューを開く` button and updates `aria-expanded`.
- `header-menu-links` exposes `About` (`/about`), `プライバシーポリシー` (`/privacy-policy`), and `免責事項` (`/disclaimer`).
- `static-info-pages` renders readable single-column content (`max-w-2xl`) on `/about`, `/privacy-policy`, and `/disclaimer` with internal cross-links intact.
- `responsive-bounds` keeps `scrollWidth <= clientWidth` across desktop (`1440x900`) and mobile (`390x844`) viewports.

## How to get to it (user POV)

- Choose the `メニューを開く` hamburger button in the top-right corner of the header at any viewport width, then choose **About**, **プライバシーポリシー**, or **免責事項**.
- Choose the `プライバシーポリシー` or `免責事項` links inside `/about`, or the `免責事項ページ` link inside `/privacy-policy`.
- Choose `homura's recipe book` in the top-left of the header to return to `/`.

## Driving it with verify-recipes

Preconditions:

- `verify-recipes.sh doctor --run-id <id>` prints `DOCTOR OK`.
- A dedicated browser tab is open via `verify-recipes.sh open --run-id <id> --path /`.
- `PAGE_ID` is loaded from `/tmp/recipe-book-verify-state/<id>/page_id`.

- **Open header dropdown menu on mobile.** Switch to mobile by auditing `/`: `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path / --name nav-home --viewport mobile`. Snapshot the header with `orca browser snapshot --page "$PAGE_ID" --interactive --selector header`, click the button labeled `メニューを開く` with `orca browser click --page "$PAGE_ID" --element <menu-button-ref> --json`, then save proof with `.agents/skills/verify/scripts/verify-recipes.sh capture --run-id <id> --name header-menu-open`. The saved snapshot and screenshot show `About`, `プライバシーポリシー`, and `免責事項` in the open menu.
- **Navigate via header menu to About.** Snapshot the header with `orca browser snapshot --page "$PAGE_ID" --interactive --selector header`, click `About` with `orca browser click --page "$PAGE_ID" --element <about-link-ref> --json`, wait with `orca browser wait --page "$PAGE_ID" --url /about --json`, and run `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path /about --name about --viewport mobile --check-links`. Output reports `"ok": true`, `"h1": "About"`, `"horizontalOverflow": false`, and `"brokenLinks": 0`.
- **Audit Privacy Policy and Disclaimer pages.** Run `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path /privacy-policy --name privacy-policy --viewport desktop --check-links` and `.agents/skills/verify/scripts/verify-recipes.sh audit --run-id <id> --path /disclaimer --name disclaimer --viewport mobile --check-links`. Both report `"ok": true` and `"horizontalOverflow": false`.

## Gotchas

- `orca browser viewport` persists across navigations until you run another `viewport` command or `orca browser viewport --reset`. Always pass `--viewport desktop` or `--viewport mobile` explicitly in `audit`.
- `Header.astro` uses the same hamburger dropdown (`メニューを開く`) at both desktop and mobile viewports; there are no inline desktop links or `<footer>` element in `BaseLayout.astro`.
- `orca browser snapshot --interactive --selector header` prints element handles as `ref=e123`; pass them with a leading `@` (for example `--element @e123`) when calling `orca browser click`.
