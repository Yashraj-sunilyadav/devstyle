# DevStyle

**A visual CSS editor for Chrome.** Select an element, adjust its styles on the page, and copy the result into your project.

![Chrome extension](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)
![Version](https://img.shields.io/badge/version-2.4.2-blue)

<!-- Add an optimized animated preview at docs/demo.gif when one is available. -->

## What DevStyle does

DevStyle puts a compact inspector on top of the active webpage. It helps frontend developers explore layout and styling by changing CSS in place, seeing the result immediately, and exporting the changes in a format they can use in their codebase.

## Features

### Inspect and navigate

- Start from the toolbar popup or `Ctrl+Shift+E` (`⌘+Shift+E` on macOS).
- Hover to highlight elements and click to select one.
- Search the available CSS controls by property name.
- Inspect a visible layout tree and highlight its elements on the page.
- Drag the DevStyle panel to a convenient position and resize it.

### Edit styles live

- **Layout:** dimensions, position, offsets, and stacking order.
- **Typography:** family, size, weight, color, alignment, line height, and letter spacing.
- **Appearance:** colors, opacity, and shadows with dedicated color and shadow controls.
- **Spacing:** margin, padding, and gap, with a visual box model and measurements.
- **Flexbox and Grid:** inspect and edit the relevant container properties when the selected element uses those layouts.
- **Element controls:** move and resize elements directly on the page.
- **Interactive states:** preview and edit supported hover, focus, and active styles.
- **Color tools:** inspect page colors, check text contrast, and get contrast suggestions.
- **Fonts:** browse system and Google Fonts, preview choices, and use the selected font in the page.

Changes are tracked so you can undo, redo, reset a property, reset an element, or reset all changes. DevStyle can save and restore edits for a page.

### Export your work

- Copy CSS for the selected element’s changes or copy all tracked changes.
- Choose CSS, Tailwind, or React-style output where available.
- CSS output uses a unique selector; font imports are included when required.

Always review generated output against your project’s conventions before committing it.

## Quick start

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Select **Load unpacked** and choose the repository folder.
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
| `Ctrl+Z` / `⌘+Z` | Undo |
| `Ctrl+Shift+Z` / `⌘+Shift+Z` | Redo |
| Hold `Alt` and hover | Measure spacing and dimensions; click to pin |

## Privacy and permissions

DevStyle uses Chrome Manifest V3 and requests `activeTab`, `scripting`, and `storage`. Page inspection begins when you invoke the extension; it does not inject its content script on every page load. The extension uses storage for its saved editing state. Google Fonts features require access to Google Fonts hosts.

## Demo

A short demo GIF or video preview can go here. For an inline preview, add an optimized GIF to `docs/demo.gif` and uncomment this line:

```markdown
![DevStyle demo](docs/demo.gif)
```

For a full video, add a clickable thumbnail that links to a hosted video or release asset. GitHub supports uploaded videos in issues and pull request comments; a README is best served by an embedded GIF or a thumbnail link. [GitHub README documentation](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) · [Attaching files](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files)

## Contributing

Bug reports, feature ideas, and pull requests are welcome. Include the Chrome version, the page or layout involved, and steps to reproduce for bug reports. Please avoid sharing private page data in screenshots or issue descriptions.

## Repository layout

```text
├── background.js   # Extension service worker
├── content.js      # Inspector and in-page editor
├── manifest.json   # Manifest V3 configuration
├── popup.html      # Toolbar popup
├── popup.css       # Popup styles
├── popup.js        # Popup behavior
└── icons/          # Extension icons
```

---

**DevStyle — see the CSS, change the CSS.**
