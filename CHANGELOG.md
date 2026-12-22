# Changelog

## 2.3.0

### Added
- **Hover / focus / active styles.** A Normal | :hover | :focus | :active switch. State edits go into a CSP-safe stylesheet DevStyle adds to the page, are previewed without the mouse, and export as `selector:hover { … }` in CSS and `hover:` variants in Tailwind. Undo, reset and saved changes include them.
- **Shadow builder** (new Effects section): presets, up to three layers with sliders, color, opacity and inset. Tailwind export maps exact matches to `shadow-sm` … `shadow-2xl` / `shadow-inner`.
- **Measure tool:** hold Alt and hover to see distances to the selected element, or its own margin and padding; Alt+click pins, Esc clears.
- **New logo.** Three versions in `docs/brand/` (Mark 1 Spark Select, Mark 2 Curly Spark, Mark 3 Frame D). Mark 1 is the new extension icon, with a simplified version for 16 and 32 px, readable on light and dark toolbars. `npm run icons -- <mark>` re-renders the icons. The popup shows the logo instead of a text symbol.

### Fixed
- **Google Fonts on strict sites (GitHub and others).** Their Content-Security-Policy blocked the font files and filled the console with errors. The extension now downloads the fonts itself and adds them with the FontFace API, which the page's font policy doesn't govern. Adds host access to `fonts.googleapis.com` and `fonts.gstatic.com` only.
- Exports write solid colors as hex instead of `rgb()`.
- Number and color inputs without a CSS property (like the shadow sliders) were wired as generic inputs.

## 2.2.0

### Added
- **Font picker.** Font Family is now a searchable list of fonts the page uses, the full Google Fonts catalog (~1,900 families, popular ones first) and system fonts, each previewed in its own font. Previews load only for visible rows, 20 per small request using Google's `text=` subsetting. Search by name or type (`serif`, `mono`, `display`, `script`), with names that start with the search ranked first; keyboard navigation. Picking a Google Font loads it with the weights Google actually serves; Copy CSS adds the `@import`, and the field has Copy `<link>` / Copy `@import` buttons. A typed name that isn't in the list is checked with Google and loaded if it exists. Warns when a site's CSP blocks Google Fonts. Saved changes reload their fonts.
- `npm run update-fonts` regenerates the Google Fonts list (`scripts/update-google-fonts.mjs`).
- **Tailwind and React export.** A CSS / Tailwind / React toggle above Copy. Tailwind uses named classes when a value matches the default theme (`w-64`, `text-red-500`, `rounded-lg`) and exact arbitrary values otherwise. React gives a `style={{}}` object with unitless numbers where React expects them. The choice is remembered.
- **Saved changes.** Edits are saved per page in `chrome.storage.local`. Starting DevStyle on that page later offers Re-apply / Not now / Delete. Re-applied changes are one undo step.
- **Eyedropper** on every color field (Chrome's EyeDropper API).
- **Page palette:** swatches of the 12 most used colors on the site.
- **Contrast checker** for the text color: WCAG ratio against the effective background, AA/AAA badges for normal or large text, and a one-click fix.
- Color fields accept `rgb()`, `hsl()`, names and `transparent`, and flag invalid values.
- Tailwind unit tests (42 mappings) and browser tests for every new feature.

### Fixed
- Inter, Roboto and Poppins in the old font list never loaded, so they only showed if installed on your computer.
- Transparent backgrounds showed as `#000000` in the color field.
- The layout tree indented rows with inline `style=""` attributes, which a strict Content-Security-Policy blocks.
- Removed six unused functions; ESLint now reports 0 warnings.

### Permissions
- Adds `storage` (no extra install warning).

## 2.1.0

### Added
- **Undo / redo** for every edit (buttons, `Ctrl+Z`, `Ctrl+Shift+Z` / `Ctrl+Y`). Typing in one field or one drag is a single step.
- **Changes** section: each changed property with `old → new` and its own reset, other edited elements, and "Reset all changes on this page".
- **Reset element** button.
- **Copy all**: exports every edited element as one stylesheet.
- Popup explains why DevStyle can't start on `chrome://` pages, the Web Store, or local files.
- End-to-end tests (Playwright), ESLint and Prettier.

### Changed
- **Copy CSS** copies only what you changed, wrapped in a selector that matches only that element. It used to copy every inline style, including the site's own, with no selector.
- The panel and overlays live in a **Shadow DOM**, so website CSS can't restyle them.
- DevStyle is **injected only when you start it** (toolbar button or `Ctrl+Shift+E`) instead of loading on every page. Permissions are now `activeTab` + `scripting`.
- Source moved to `src/` and split into one file per feature; `npm run build` creates `dist/`.

### Fixed
- Hovering or clicking a row in the Layout tree, pressing `Esc` with the layout inspector open, and editing grid tracks threw errors (four helper functions were missing).
- DevStyle's CSS (for example `input[type="number"]`) was applied to every website you visited.
- Typing in the panel could trigger the website's own keyboard shortcuts.
- Entering move mode set `position: relative` even if you never dragged.
- Resizing an element with padding jumped by the padding and border on the first drag.
- `H` and `M` fired together with `Ctrl`/`Cmd`/`Alt`.
- Dragging wiped an inline `user-select` the page had set on `<body>`.
- Copy CSS failed on plain `http://` pages.
- The panel kept a ResizeObserver running after it closed, which threw an error when the window was resized.

## 2.0.0
- Grid and layout inspector, Flexbox controls, visual resize, box model, keyboard shortcuts.
