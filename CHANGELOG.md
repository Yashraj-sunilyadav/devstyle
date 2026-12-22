# Changelog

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
