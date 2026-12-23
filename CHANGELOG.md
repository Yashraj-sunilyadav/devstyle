# Changelog

## 2.7.2

### Changed
- Typography, Appearance and Border use the same layout as Layout: the name above, the control below; Size and Letter Spacing side by side.
- Export → Design system is just **Preview** and **Download**; **Copy for AI** is in the preview.

## 2.7.1

### Fixed
- **Full page image** now captures to the last scroll on apps that scroll a box inside the page (the window itself doesn't scroll), keeps going while a page loads more content, and hides the scroll box's scrollbar.
- Edits no longer replay the panel's opening animation, so the panel stays still instead of popping up on every change; scroll position in the Code and Export tabs is kept.
- Compact mode keeps the element row, state menu and Edit / Code / Export tabs.

### Changed
- Export tab is a minimal grouped list: Assets, Screenshot, Design system, one small button per row.
- Labels in Typography, Appearance and Border start from the left, like Layout.

## 2.7.0

### Added
- **Design system export** (Export tab): reads the page and writes an AI-ready `DESIGN.md` covering colors by role with action and hover colors, fonts and type roles, spacing, radius, borders, shadows, icons (style, sizes, colors, icon set), the page skeleton (sections, containers, grids, breakpoints), component CSS for buttons, inputs, cards and links, and the site's CSS variables. **Copy for AI**, **Preview**, or a ZIP with `tokens.json`, `variables.css` and `tailwind.config.js`.
- **Full page image** (Export tab): scrolls and stitches the page into one PNG, hiding DevStyle and repeating fixed/sticky elements.
- Edit tab: Decoration, Case and Align buttons, italic toggle, opacity slider, filter presets, per-side border editor, **More properties** with **Add property**.

### Changed
- Typography, Appearance and Border use label-left rows like a design tool.
- Code tab is an editor: file tabs, toolbar, line numbers, status line.
- The CSS editor keeps shorthands as typed; Tailwind output joins padding and margin (`p-6`).

## 2.6.0

### Panel redesign
- Three tabs: **Edit** (visual controls), **Code** (code in every format, the CSS and HTML editors) and **Export** (copy, download, assets).
- The element sits in its own row with a **Normal ▾** state menu (Normal, :hover, :focus, :active, each with a short hint and a dot when it has changes) instead of the full-width state bar.
- The eye (hide) and a ⋯ menu (Edit text, Remove element, Page assets) sit on the tab row above search. The Text button is gone: double-click text to edit it.
- The footer is one slim row: undo, redo, the change count (status messages slide in over it) and Reset.

### Added
- **Bootstrap 5 export**: utility classes for display, flex, spacing, gap, font weight/style/size, text alignment and case, position, sizing, radius, opacity, overflow, z-index and more; anything without a utility stays in a `style` attribute.
- **Code tab** shows the converted code for this element or all changes, read-only for Tailwind / Bootstrap / React, editable for CSS.
- **Copy CSS / Copy all** at the bottom of the Edit tab, in the format picked in the Code tab.
- **Export tab** for assets: **Selected element** (its images and SVGs) and **All assets** (the whole page as one ZIP, only SVGs, only images, or browse). Design system export is marked as coming soon.

### Changed
- The CSS editor shows styles the way you write them (`padding: 24px`, not four longhands).

## 2.5.0

### Added
- **Edit text:** double-click text inside the selected element, or press **Text** in the new tool row, and type on the page. Enter finishes, Shift+Enter adds a line, Esc cancels.
- **HTML editor:** a new **HTML** section with the element's markup in a highlighted editor; Apply (or Ctrl+Enter) writes it back. Classes, attributes and content change in place; a changed `style` attribute goes through the style tracker; a different tag swaps the element.
- **Hide and remove elements**, and a **Hidden elements** list with a switch for each and **Show all**.
- **CSS code editor** (**Code** section): edit the element's styles as CSS, or write CSS for the whole page with any selectors. Page CSS is saved and included in **Copy all**.
- **Page assets:** list and download the page's images, SVGs (inline ones too), icons, videos and fonts, one by one or as a ZIP. Files on other sites use the new optional "all sites" permission, asked for once in a small window.
- Text, HTML, removed elements and page CSS are undoable, shown in Changes, saved with the page and re-applied with the rest.

## 2.4.2

- Popup fits without a scrollbar: 526px tall (Chrome caps popups at 600px), with tighter card height, gaps and padding.

## 2.4.1

- Popup: back to the original design (brand row, Handy Shortcuts cards, animated "Developed by Yazz" signature), with a theme button (icon only, top right) that cycles Auto → Light → Dark like the panel's. Shortcut cards use the line icons, keys show ⌘/⌥ on Mac, and the whole popup, signature included, has a light version.
- Fixed text showing in italics on some Windows PCs: "Inter" is no longer in the font list (popup and panel use Segoe UI / the system font).

## 2.4.0

### Design
- New design system in `src/content/theme.css`: theme tokens for every color, a modern system font stack instead of Arial, consistent radii and spacing.
- Interface modeled on professional design tools: flat sections with hairline dividers, 28px controls with borders on hover, units inside fields, related fields side by side (Width | Height, Flexbox dropdowns), one accent color.
- Line-icon set (`icons.js`) replaces the emoji section icons and text buttons.
- Header: logo, the selected element as a chip, and icon buttons for pick another element, theme, compact and close.
- **Light theme**, following the system by default; switch Auto / Light / Dark in the panel or popup.
- **Inspect mode** shows a DevStyle badge at the top of the page and a label with tag, class and size on the hovered element.
- Popup redesigned around a 56px logo, with platform-aware shortcut keys and the theme switch.
- **Logo Mark 4**: Mark 1 with no outer margin and a 40% larger spark, now the extension icon. Mark 1 is kept.
- Motion: panel and sections animate in, buttons press; all off with reduced motion.

### Added
- Drag a number field's label to change its value (Shift ×10, Alt ×0.1); Shift+↑/↓ changes it by 10. A drag is one undo step.
- Copy buttons confirm with "✓ Copied".

### Fixed
- The dropdown arrow is drawn with CSS gradients; an inline `data:` image would have been blocked on strict-CSP sites.
- The element name reads as one line for screen readers ("h1#title").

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
