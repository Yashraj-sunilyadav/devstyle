# DevStyle

**A visual CSS editor for Chrome.** Select an element, adjust its styles on the page, and copy the result into your project.

![Chrome extension](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)
![Version](https://img.shields.io/badge/version-2.7.2-blue)

## What DevStyle does

DevStyle puts a compact inspector on top of the active webpage. It helps frontend developers explore layout and styling by changing CSS in place, seeing the result immediately, and exporting the changes in a format they can use in their codebase.

## Features

The panel has three tabs: **Edit** for the visual controls (with **Copy CSS** at the bottom), **Code** for the code, and **Export** for assets, a full-page image and the design system. The element you're editing sits at the top with a **Normal ▾** menu to switch to `:hover`, `:focus` or `:active`.

<p>
  <img src="docs/screenshots/panel-light.png" width="250" alt="Edit tab">
  <img src="docs/screenshots/code-tab.png" width="250" alt="Code tab">
  <img src="docs/screenshots/export-tab.png" width="250" alt="Export tab">
</p>

### Inspect and navigate

- Start from the toolbar popup or `Ctrl+Shift+E` (`⌘+Shift+E` on macOS).
- Hover to highlight elements and click to select one.
- Search the available CSS controls by property name.
- Inspect a visible layout tree and highlight its elements on the page.
- Drag the DevStyle panel to a convenient position and resize it.

### Edit tab

- **Layout:** dimensions, position, offsets, and stacking order.
- **Typography:** family, size, weight, color, alignment, line height, and letter spacing.
- **Appearance:** colors, opacity, and shadows with dedicated color and shadow controls.
- **Spacing:** margin, padding, and gap, with a visual box model and measurements.
- **Flexbox and Grid:** inspect and edit the relevant container properties when the selected element uses those layouts.
- **Element controls:** move and resize elements directly on the page.
- **States:** pick `:hover`, `:focus` or `:active` from the **Normal ▾** menu to preview and edit that state.
- **Color tools:** inspect page colors, check text contrast, and get contrast suggestions.
- **Fonts:** browse system and Google Fonts, preview choices, and use the selected font in the page.
- **Text style buttons:** Decoration (underline, strikethrough, overline), Case (Aa, AA, aa) and Align, plus an italic toggle next to the weight.
- **Opacity and filters:** an opacity slider and Gray / Invert / Blur presets.
- **Borders:** edit all sides or just top, right, bottom or left: style, width and color, plus the radius.
- **More properties:** every other property the element has (the ones the page set come first), editable, and **Add property** for anything else.
- **Text:** double-click any text inside the selected element and type. Enter finishes, Shift+Enter adds a line, Esc cancels.
- **Copy CSS / Copy all** at the bottom copy this element's changes or all of them, in the format picked in the Code tab.
- **Hide and remove:** the eye button hides the element (`display: none`); **Remove** in the ⋯ menu takes it out of the page. Both are listed under **Hidden elements**, where a switch turns each one back on, or **Show all** restores everything.

### Code tab

- An editor with file tabs (**CSS**, **Tailwind**, **Bootstrap**, **React**, **HTML**), line numbers and a Copy button.
- **CSS** is editable, with syntax highlighting: type CSS for **this element** (applied as you type, in step with the Edit controls) or for the **whole page** with any selectors, like a user stylesheet.
- **Tailwind**, **Bootstrap** and **React** show your changes converted, for this element or all changes, with a Copy button. Bootstrap uses utility classes (`d-flex`, `p-3`, `fw-bold`, `rounded-pill`…) and keeps the rest as a `style` attribute.
- **HTML:** the element's markup. Change tags, classes, attributes or content and press **Apply** (or Ctrl+Enter). Changing the tag swaps the element.

### Export tab

- **Selected element:** download the images and SVGs inside the element you selected.
- **All assets:** download every image, SVG, icon, video and font on the page as one ZIP, only the SVGs or only the images, or browse them all with previews and filters. Files on other sites need one-time permission to read files from any site (optional; Chrome asks the first time).
- **Full page image:** a PNG from the top to the last scroll, including apps that scroll a box inside the page instead of the page itself, and pages that load more while you scroll. Sticky headers appear once.
- **Design system:** everything an AI needs to build pages in the same style, as a **Preview** (with **Copy for AI**, which copies a `DESIGN.md`) or a ZIP with `DESIGN.md`, `tokens.json`, `variables.css` and `tailwind.config.js`. It covers:
  - colors by role, with the action colors of buttons and links and their hover colors
  - fonts and the type scale (H1–H4, body, button, link)
  - spacing scale and base unit, corner radius, borders and shadows
  - icons: style (outline or solid), sizes, colors and the likely icon set
  - the page skeleton: header, sections, footer, container width, grids and columns, breakpoints
  - components: buttons, inputs, cards and links as CSS
  - the site's own CSS variables

<p><img src="docs/screenshots/design-system.png" width="760" alt="Design system preview"></p>

Changes are tracked so you can undo, redo, reset a property, reset an element, or reset all changes. DevStyle saves edits for a page, including text and HTML edits, removed elements and page CSS, and offers to re-apply them next time. CSS output uses a unique selector; font imports are included when required.

Always review generated output against your project’s conventions before committing it.

## Quick start

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Run `npm install` and `npm run build`, then select **Load unpacked** and choose the `dist` folder. (Or unzip a release's extension zip and choose that folder.)
4. Open a regular webpage and click DevStyle, or use `Ctrl+Shift+E` (`⌘+Shift+E` on macOS).
5. Select an element, make edits, then copy the CSS or other available export.

DevStyle injects into the current tab after you invoke it. Browser-internal pages and the Chrome Web Store do not allow extension injection.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Shift+E` / `⌘+Shift+E` | Start DevStyle |
| `H` | Pick another element |
| `M` | Move the selected element |
| `Esc` | Cancel the active mode |
| Double-click text | Edit the text (Enter to finish, Esc to cancel) |
| `Ctrl+Enter` in the HTML editor | Apply the HTML |
| `Ctrl+Z` / `⌘+Z` | Undo |
| `Ctrl+Shift+Z` / `⌘+Shift+Z` | Redo |
| Hold `Alt` and hover | Measure spacing and dimensions; click to pin |

## Privacy and permissions

DevStyle uses Chrome Manifest V3 and requests `activeTab`, `scripting`, and `storage`. Page inspection begins when you invoke the extension; it does not inject its content script on every page load. The extension uses storage for its saved editing state. Google Fonts features require access to Google Fonts hosts. The asset downloader can optionally ask for access to all sites, only to read files on other sites that you choose to download; nothing is sent anywhere.

Read the full [DevStyle Privacy Policy](PRIVACY.md).

## Demo

[▶ Watch the DevStyle promo video](docs/videos/devstyle-promo.mp4) (MP4, 1:1)

For an inline preview, an optimized GIF can be added as `docs/demo.gif`:

```markdown
![DevStyle demo](docs/demo.gif)
```

For a full video, add a clickable thumbnail that links to a hosted video or release asset. GitHub supports uploaded videos in issues and pull request comments; a README is best served by an embedded GIF or a thumbnail link. [GitHub README documentation](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) · [Attaching files](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files)

## Contributing

Bug reports, feature ideas, and pull requests are welcome. Include the Chrome version, the page or layout involved, and steps to reproduce for bug reports. Please avoid sharing private page data in screenshots or issue descriptions.

## Repository layout

```text
├── src/
│   ├── manifest.json     # Manifest V3 configuration
│   ├── background.js     # Service worker: starts DevStyle, Google Fonts, asset downloads
│   ├── popup.*           # Toolbar popup
│   ├── permission.*      # Window that asks for the optional "all sites" permission
│   ├── icons/
│   └── content/          # The in-page editor, one file per feature
│       ├── build-order.json
│       ├── editor.js, changes.js, persist.js, copy-css.js, ...
│       ├── dom-edits.js  # Text and HTML editing, hide / remove
│       ├── code-editor.js# CSS code editor
│       ├── assets.js     # Page asset downloader
│       └── content.css, theme.css
├── scripts/build.mjs     # Builds dist/ (joins src/content into content.js)
├── tests/                # End-to-end tests in Chrome (Playwright)
└── dist/                 # Built extension: load this folder in Chrome
```

To work on it: `npm install`, then `npm run build` and load `dist/` with **Load unpacked**. `npm test` runs the tests, `npm run lint` checks the code.

---

**DevStyle — see the CSS, change the CSS.**
