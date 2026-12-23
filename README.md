<p align="center">
  <img src="docs/brand/mark-4.svg" width="84" alt="DevStyle logo">
</p>

<h1 align="center">DevStyle</h1>

<p align="center">
  <b>Edit any website live, like Figma on top of the page.</b><br>
  Click an element, change its CSS, text or HTML, then copy the code, download the page's assets, or extract its whole design system for AI.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-2.7.2-4f46e5" alt="Version 2.7.2">
  <img src="https://img.shields.io/badge/Chrome%20%26%20Edge-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white" alt="Chrome and Edge, Manifest V3">
  <img src="https://img.shields.io/badge/price-free-22c55e" alt="Free">
</p>

<p align="center">
  <a href="#install-in-6-steps"><b>Install</b></a> ·
  <a href="#use-it-in-30-seconds"><b>Use it</b></a> ·
  <a href="#features"><b>Features</b></a> ·
  <a href="https://github.com/Yashraj-sunilyadav/devstyle/releases/latest"><b>Download</b></a>
</p>

> **Just want to use it?** Get the ready-to-install extension from **[devstyle-extension](https://github.com/Yashraj-sunilyadav/devstyle-extension)**: download the ZIP, load it in Chrome, done. Every version is there too.
>
> **This repo** is the open-source code: read it, build it, and contribute.

<p align="center">
  <img src="docs/screenshots/panel-light.png" width="250" alt="Edit tab">
  <img src="docs/screenshots/code-tab.png" width="250" alt="Code tab">
  <img src="docs/screenshots/export-tab.png" width="250" alt="Export tab">
</p>

---

## Contents

1. [What is DevStyle?](#what-is-devstyle)
2. [Install in 6 steps](#install-in-6-steps)
3. [Use it in 30 seconds](#use-it-in-30-seconds)
4. [Features](#features)
   - [Edit tab](#edit-tab) · [Code tab](#code-tab) · [Export tab](#export-tab)
5. [Keyboard shortcuts](#keyboard-shortcuts)
6. [Privacy and permissions](#privacy-and-permissions)
7. [Demo video](#demo-video)
8. [For developers](#for-developers)
9. [Contributing](#contributing)

---

## What is DevStyle?

DevStyle is a free browser extension for frontend developers, designers and CS students. It puts a compact inspector panel on top of any webpage:

- **Edit live:** click any element and change its layout, fonts, colors, spacing, borders and more. You see the result instantly.
- **Get the code:** copy your changes as CSS, Tailwind, Bootstrap or React.
- **Take what you need:** download the page's images, SVGs and fonts, save a full-page screenshot, or extract the site's design system as a `DESIGN.md` you can give to ChatGPT or Claude.

Nothing is sent anywhere. Your edits stay in your browser.

---

## Install in 6 steps

> Takes about a minute. Works in **Chrome**, **Edge**, **Brave** and other Chromium browsers.
>
> Prefer a plain download? The **[devstyle-extension](https://github.com/Yashraj-sunilyadav/devstyle-extension)** repo has the same extension with a one-click **Code → Download ZIP**, plus every older version.

### 1. Download the extension

Go to [**Releases**](https://github.com/Yashraj-sunilyadav/devstyle/releases/latest) and download **`devstyle-extension.zip`**.
Don't use "Source code (zip)": that's the code, not the ready-to-use extension.

<img src="docs/install/step-1.png" width="720" alt="Step 1: download devstyle-extension.zip from Releases">

### 2. Unzip it

Right-click the zip and choose **Extract All…** (on Mac, double-click it). You get a folder with **`manifest.json`** inside. Keep this folder; Chrome loads DevStyle from it.

<img src="docs/install/step-2.png" width="720" alt="Step 2: extract the zip">

### 3. Open the extensions page

Type **`chrome://extensions`** in the address bar and press Enter. In Edge it's `edge://extensions`, and in Brave `brave://extensions`.

<img src="docs/install/step-3.png" width="720" alt="Step 3: open chrome://extensions">

### 4. Turn on Developer mode

Use the switch in the **top-right corner**. In Edge it's in the left sidebar.

<img src="docs/install/step-4.png" width="720" alt="Step 4: turn on Developer mode">

### 5. Click "Load unpacked"

Choose the **folder from step 2** (the one that contains `manifest.json`). DevStyle appears in your extensions.

<img src="docs/install/step-5.png" width="720" alt="Step 5: Load unpacked and choose the folder">

### 6. Pin it and start

Click the 🧩 puzzle icon in the toolbar and pin **DevStyle**. Then open any website and click DevStyle → **Inspect Element**, or press **`Ctrl+Shift+E`** (`⌘+Shift+E` on Mac).

<img src="docs/install/step-6.png" width="720" alt="Step 6: pin DevStyle and start">

<details>
<summary><b>Something not working?</b></summary>

- **"Manifest file is missing or unreadable":** you chose the wrong folder. Pick the folder that directly contains `manifest.json`, not the zip and not a parent folder.
- **Nothing happens on a page:** browsers don't allow extensions on their own pages (`chrome://…`, the Chrome Web Store, the new tab page). Try any normal website.
- **Full page image says "Chrome needs a click first":** start DevStyle with the toolbar icon or `Ctrl+Shift+E`, then try again.
- **Updating:** download the new zip, replace the folder's contents, then press ↻ on DevStyle in `chrome://extensions`.

</details>

---

## Use it in 30 seconds

1. On any website, press **`Ctrl+Shift+E`** and click an element.
2. **Edit tab:** change sizes, fonts, colors, spacing… Double-click text to rewrite it.
3. **Code tab:** see your changes as CSS, Tailwind, Bootstrap or React, or type CSS yourself.
4. **Export tab:** download assets, a full-page image, or the design system.
5. Press **Copy CSS** at the bottom of the Edit tab and paste it into your project.

---

## Features

### Edit tab

- **Layout:** size, position, offsets and stacking order.
- **Typography:** font (1,900+ Google Fonts with search), size, weight, italic, color, line height, letter spacing, decoration, case and alignment.
- **Appearance:** background color, an opacity slider, and Gray / Invert / Blur filters.
- **Border:** edit all sides or just one: style, width, color and radius.
- **Spacing:** margin, padding and gap, with a visual box model.
- **Flexbox and Grid:** container controls when the element uses them.
- **Effects:** a shadow builder with presets and layers.
- **More properties:** every other property the element has, editable, plus **Add property**.
- **States:** pick `:hover`, `:focus` or `:active` from the **Normal ▾** menu to edit those states.
- **Content:** double-click text to edit it; hide (👁) or remove elements, and bring them back from **Hidden elements**.
- **Tools:** move and resize on the page, measure distances (hold `Alt`), eyedropper and page colors, contrast checker.
- **Copy CSS / Copy all** at the bottom.
- Undo, redo and reset; edits are saved per page and offered again next time.

### Code tab

<img src="docs/screenshots/code-tab.png" width="300" align="right" alt="Code tab">

- An editor with file tabs: **CSS**, **Tailwind**, **Bootstrap**, **React** and **HTML**, with line numbers and Copy.
- **CSS** is editable: write CSS for this element (applied as you type) or for the whole page with any selectors.
- **Tailwind**, **Bootstrap** and **React** show your changes converted, for this element or all of them.
- **HTML:** edit tags, classes, attributes or content, then Apply.

<br clear="right">

### Export tab

<img src="docs/screenshots/export-tab.png" width="300" align="right" alt="Export tab">

- **Assets:** download the images and SVGs inside the selected element, or every image, SVG, icon, video and font on the page as a ZIP (or only SVGs / only images), or browse them all.
- **Full page image:** a PNG from the top to the last scroll, including web apps that scroll a box instead of the page, and pages that load more as you scroll.
- **Design system:** a **Preview** (with **Copy for AI**) or a ZIP with `DESIGN.md`, `tokens.json`, CSS variables and a Tailwind config. It covers:
  - colors by role, with action and hover colors
  - fonts and the type scale
  - spacing, corner radius, borders and shadows
  - icons (style, sizes, colors, icon set)
  - the page skeleton: sections, container, grids and breakpoints
  - component CSS for buttons, inputs, cards and links

<br clear="right">

<p align="center"><img src="docs/screenshots/design-system.png" width="760" alt="Design system preview"></p>

---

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

---

## Privacy and permissions

DevStyle runs only when you start it, on the tab you start it on. It collects no data and has no analytics or ads.

- `activeTab`, `scripting`: open the editor on the current tab when you start it.
- `storage`: remember your edits and settings, in your browser only.
- Google Fonts: load the fonts you pick.
- **Optional** access to all sites: asked only the first time you download assets stored on another site.

Read the full [Privacy Policy](PRIVACY.md).

---

## Demo video

[▶ Watch the DevStyle promo video](docs/videos/devstyle-promo.mp4)

---

## For developers

The extension is built from `src/` into `dist/`:

```bash
npm install
npm run build      # builds dist/ (load this folder with "Load unpacked")
npm test           # end-to-end tests in Chrome
npm run lint
```

```text
├── src/
│   ├── manifest.json      # Manifest V3 configuration
│   ├── background.js      # Service worker: start, Google Fonts, asset downloads, screenshots
│   ├── popup.*            # Toolbar popup
│   ├── permission.*       # Window that asks for the optional "all sites" permission
│   └── content/           # The in-page editor, one file per feature
├── scripts/build.mjs      # Builds dist/
├── tests/                 # End-to-end tests (Playwright)
└── docs/                  # Screenshots, install images, brand
```

To publish a release, run `npm run build`, zip the **contents** of `dist/` as `devstyle-extension.zip`, and attach it to a GitHub Release.

---

## Contributing

Bug reports, ideas and pull requests are welcome. For bugs, include the browser version, the page, and steps to reproduce. Please don't share private page data in screenshots.

If DevStyle helps you, a ⭐ on the repo helps others find it.

**Related:** [devstyle-extension](https://github.com/Yashraj-sunilyadav/devstyle-extension), the ready-to-install builds of every version, for people who just want to use DevStyle.

---

<p align="center">
  <b>Developed by <a href="https://www.yazzh.online/">Yazzh</a></b><br>
  DevStyle: see the CSS, change the CSS.
</p>
