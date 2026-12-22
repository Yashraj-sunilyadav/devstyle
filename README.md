<div align="center">

<img src="docs/brand/mark-4.svg" width="104" height="104" alt="DevStyle logo">

# DevStyle

**Visual CSS editing for frontend developers.**

Select an element. Change the CSS. See the result instantly.

![Version](https://img.shields.io/badge/version-2.4.0-black)
![Manifest](https://img.shields.io/badge/Manifest-V3-blue)
![Status](https://img.shields.io/badge/status-active%20development-yellow)
![License](https://img.shields.io/badge/license-MIT-green)
![Chrome](https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white)

[View on GitHub](https://github.com/Yashraj-sunilyadav/devstyle) · [Report a Bug](https://github.com/Yashraj-sunilyadav/devstyle/issues/new?labels=bug) · [Request a Feature](https://github.com/Yashraj-sunilyadav/devstyle/issues/new?labels=enhancement)

</div>

---

> **Don't guess the CSS value. See it.**
> DevStyle is a Chrome extension that brings a visual CSS editing workflow directly onto any webpage. Select an element, inspect its layout, modify styles in real time, move or resize it visually, and copy the resulting CSS.

<!--
  TODO: record a 10–15 second GIF and save it as docs/demo.gif, then uncomment the line below.
  Suggested flow: Ctrl+Shift+E → click a card → drag width → change color → Ctrl+Z → Copy CSS.
-->
<!-- ![DevStyle demo](docs/demo.gif) -->

<p align="center">
  <img src="docs/screenshots/panel-dark.png" width="360" alt="DevStyle panel, dark theme">
  &nbsp;
  <img src="docs/screenshots/panel-light.png" width="360" alt="DevStyle panel, light theme">
</p>
<p align="center">
  <img src="docs/screenshots/inspect-mode.png" width="740" alt="Inspect mode with the DevStyle badge and element label">
</p>

## 📚 Table of Contents

- [What is DevStyle?](#-what-is-devstyle)
- [Features](#-current-features)
- [Feature Details](#-feature-details)
- [Keyboard Shortcuts](#️-keyboard-shortcuts)
- [Why DevStyle?](#-why-devstyle)
- [Design Philosophy](#-design-philosophy)
- [Roadmap](#️-roadmap)
- [Project Structure](#️-project-structure)
- [Installation](#-installation)
- [Contributing](#-contributing)
- [Support the Project](#-support-the-project)

---

## 🎬 What is DevStyle?

Frontend developers constantly switch between a webpage, DevTools, and a code editor just to answer one simple question: *"What CSS value should I change?"*

DevStyle makes that process visual.

```mermaid
flowchart TD
    A[Webpage] --> B[Select Element]
    B --> C[Inspect Styles]
    C --> D[Edit Visually]
    D --> E[See Changes Instantly]
    E --> F[Copy CSS]
```

---

## ✨ Current Features

| Feature | Status | What it does |
|---|:---:|---|
| 🎯 Visual Inspector | ✅ | Select and inspect webpage elements |
| 📐 Layout Editor | ✅ | Edit dimensions and positioning |
| 🔤 Typography | ✅ | Edit text-related CSS |
| 🎨 Appearance | ✅ | Edit background and opacity |
| 🧱 Border Editor | ✅ | Edit borders and radius |
| 📦 Spacing Editor | ✅ | Edit margin, padding, and gap |
| ▣ Visual Box Model | ✅ | Visually edit margin, border, and padding |
| 🖱️ Move Element | ✅ | Drag elements directly on the page |
| 👆 Hover / focus / active styles | ✅ | Edit how an element looks on `:hover`, `:focus` or `:active`, previewed without the mouse |
| 🌑 Shadow builder | ✅ | Layered `box-shadow` with sliders and presets |
| 📏 Measure tool | ✅ | Hold Alt and hover to see pixel distances, like Figma |
| ↔️ Resize Element | ✅ | Resize selected elements visually |
| 🧩 Flexbox Inspector | ✅ | Inspect and edit Flexbox layouts |
| ▦ Grid Inspector | ✅ | Inspect and edit CSS Grid layouts |
| 🌐 Universal Layout Inspector | 🚧 | Visual hierarchy for component structure |
| 🔍 CSS Property Search | ✅ | Quickly find CSS properties |
| 🕘 Undo / Redo & Reset | ✅ | Step back through edits, reset a property, an element or the whole page |
| 📋 Copy CSS | ✅ | Copy only your changes as a ready-to-paste CSS rule |
| 🌬️ Tailwind & React export | ✅ | Copy changes as Tailwind classes or a React `style={{}}` object |
| 📋 Copy All | ✅ | Export every edited element as one stylesheet |
| 💾 Saved changes | ✅ | Edits are saved per page and can be re-applied after a reload |
| 💧 Eyedropper & page palette | ✅ | Pick any color on screen, or reuse the site's own colors |
| ♿ Contrast checker | ✅ | Live WCAG AA/AAA check for text, with a one-click fix |
| 🔤 Font picker | ✅ | Search all ~1,900 Google Fonts plus the page's and system fonts, previewed live; loads the font and exports its `@import` |
| 🛡️ Style isolation | ✅ | Panel lives in a Shadow DOM, so websites can't break its look |
| 🌗 Light & dark themes | ✅ | Follows your system, or pick Light / Dark |
| 🎚️ Pro inputs | ✅ | Drag a field's label to change its value, Shift+↑/↓ for steps of 10 |
| ⌨️ Keyboard Shortcuts | ✅ | Fast keyboard-driven workflow |
| 🎨 Design System Generator | 🔜 | Analyze and generate website design systems |

**Legend:** ✅ Available · 🚧 In development · 🔜 Planned

---

## 🔎 Feature Details

<details>
<summary><strong>🎯 Visual Element Inspector</strong></summary>
<br>

Select elements directly from the webpage instead of manually searching through the DOM.

- Hover to highlight elements
- Click to select an element
- Inspect the selected element (tag, ID, class)
- Select body and root-level elements
- Switch to another element quickly

</details>

<details>
<summary><strong>📐 Layout Editor</strong></summary>
<br>

Change the most common layout properties without leaving the webpage.

| Supported properties | Position modes |
|---|---|
| Width, Height | Static |
| Top, Right, Bottom, Left | Relative |
| Z-index | Absolute, Fixed, Sticky |

Changes are applied to the selected element immediately.

</details>

<details>
<summary><strong>🔤 Typography</strong></summary>
<br>

Experiment with typography visually:

- Font Family
- Font Size
- Font Weight
- Font Color
- Line Height
- Letter Spacing
- Text Alignment

This makes it easy to find the right visual value before copying it into your project.

</details>

<details>
<summary><strong>🎨 Appearance</strong></summary>
<br>

Currently supports:

- Background color
- Opacity

</details>

<details>
<summary><strong>🧱 Border</strong></summary>
<br>

Edit border styling in real time.

**Controls:** Border Width · Border Radius · Border Color · Border Style
**Styles:** None · Solid · Dashed · Dotted · Double

</details>

<details>
<summary><strong>📦 Spacing & Visual Box Model</strong></summary>
<br>

Control the spacing around and inside an element — Margin, Padding, Gap — with a live visual box model:

```
┌─────────────────────────────┐
│           MARGIN            │
│  ┌───────────────────────┐  │
│  │        BORDER          │  │
│  │  ┌─────────────────┐  │  │
│  │  │     PADDING      │  │  │
│  │  │  ┌───────────┐   │  │  │
│  │  │  │  CONTENT  │   │  │  │
│  │  │  └───────────┘   │  │  │
│  │  └─────────────────┘  │  │
│  └───────────────────────┘  │
└─────────────────────────────┘
```

Each layer (Margin, Border, Padding) exposes Top / Right / Bottom / Left controls. Also displays content width, content height, and box-sizing.

</details>

<details>
<summary><strong>🖱️ Move Elements Visually</strong></summary>
<br>

Select an element, activate **Move Element**, and drag it directly on the webpage.

Dragging translates into real CSS, for example:

```css
position: relative;
left: 50px;
top: 20px;
```

Useful when you know *where* an element should move but not the exact value.

</details>

<details>
<summary><strong>↔️ Resize Elements Visually</strong></summary>
<br>

Resize selected elements directly on the webpage using visual resize handles, instead of repeatedly editing:

```css
width: ...;
height: ...;
```

</details>

<details>
<summary><strong>🧩 Flexbox Inspector</strong></summary>
<br>

When the selected element is a Flexbox container, DevStyle exposes a dedicated Flexbox section for:

- Flex Direction
- Justify Content
- Align Items
- Flex Wrap
- Gap

</details>

<details>
<summary><strong>▦ Grid Inspector</strong></summary>
<br>

When the selected element uses CSS Grid, DevStyle provides controls for:

- Grid Template Columns / Rows
- Grid Gap, Column Gap, Row Gap
- Alignment

</details>

<details>
<summary><strong>🌐 Universal Layout Inspector (in development)</strong></summary>
<br>

Understands a selected component as a complete visual structure rather than one CSS property at a time.

```
.page
├── header
│   └── nav
│       ├── a
│       └── a
└── main
    └── section
        └── article
```

Target coverage: Flexbox, CSS Grid, block/inline layout, absolute/fixed/sticky positioning, normal flow, and mixed layouts.

</details>

<details>
<summary><strong>🕘 Undo, Redo & Reset</strong></summary>
<br>

Every edit is recorded — inputs, colors, box model, moving and resizing. Typing in one field or one drag counts as a single step.

- **Undo / Redo** with the footer buttons or `Ctrl+Z` / `Ctrl+Shift+Z`
- **Changes** section lists each changed property (`old → new`) with its own ↺ reset
- **Reset element** restores the element's original inline styles, including ones the site set itself
- **Reset all changes on this page** from the Changes section
- Other edited elements are listed there too — click one to jump to it

</details>

<details>
<summary><strong>🔍 CSS Property Search & 📋 Copy CSS</strong></summary>
<br>

Search directly for a property (`padding`, `font-size`, `border-radius`, `display`, `width`, ...) instead of opening every category manually.

**Copy CSS** copies only the properties you changed, wrapped in a selector that matches just that element:

```css
/* DevStyle: <p> .intro */
main > p.intro:nth-of-type(2) {
    width: 120px;
    color: #e11d48;
}
```

**Copy all** exports every element you edited on the page as one stylesheet.

Switch the format with the **CSS / Tailwind / React** toggle above the Copy button (DevStyle remembers your choice):

| Format | Output |
|---|---|
| CSS | `p.intro { width: 256px; color: #ef4444; }` |
| Tailwind | `w-64 text-red-500` |
| React | `style={{ width: "256px", color: "#ef4444" }}` |

Tailwind values that match the default theme become named classes (`p-4`, `text-sm`, `rounded-lg`, `text-red-500`); anything else becomes an exact arbitrary value (`w-[237px]`, `text-[#1a2b3c]`), so the result always looks the same. Color names follow the Tailwind v3 palette.

</details>

<details>
<summary><strong>👆 Hover, Focus & Active Styles</strong></summary>
<br>

Use the **Normal | :hover | :focus | :active** switch at the top of the panel. While a state is selected, every edit applies to that state only, and the element shows that look without you hovering it (the panel border turns blue as a reminder). A dot marks states that have changes.

```css
#cta {
    background-color: #2563eb;
}

#cta:hover {
    background-color: #1d4ed8;
}
```

Tailwind export adds variants (`bg-blue-600 hover:bg-blue-700`). React export notes that state styles need CSS, since inline styles can't target `:hover`. Undo, reset and saved changes include state edits.

The preview shows your own state edits. The site's own `:hover` rules still need a real hover.

</details>

<details>
<summary><strong>🌑 Shadow Builder</strong></summary>
<br>

**Effects → Box Shadow** has presets (None, Soft, Card, Floating, Inner, Glow) and up to three layers, each with X, Y, blur and spread sliders, color, opacity and inset. Shadows that match Tailwind's presets export as `shadow-md`, `shadow-lg`, …; others export as an exact `shadow-[…]` value.

</details>

<details>
<summary><strong>📏 Measure Tool</strong></summary>
<br>

Select an element, then hold **Alt** (**Option** on Mac) and hover another element: red lines show the pixel distances between them. Hover the selected element itself to see its margin (orange), padding (green) and size. **Alt + click** pins the measurement; **Esc** clears it.

</details>

<details>
<summary><strong>🔤 Font Picker</strong></summary>
<br>

**Typography → Font Family** is a searchable list. Each name is shown in its own font.

- **On this page:** fonts the website already uses
- **Google Fonts:** the whole catalog, about 1,900 families. Popular fonts (Inter, Poppins, Plus Jakarta Sans, Playfair Display, JetBrains Mono, …) come first; names that start with your search rank highest. Search by name or by type: `serif`, `mono`, `display`, `script`
- Only the rows on screen are previewed, in small batches, so opening the list stays fast
- **System:** Arial, Georgia, system-ui, …
- Type any other name and pick **Use "…"**. If it's a Google Font newer than DevStyle's built-in list, DevStyle checks with Google and loads it

Use ↑ ↓ and Enter to choose, Esc to cancel. Picking a Google Font loads it into the page with all its weights. **Copy CSS** then starts with the matching `@import`, and the field has **Copy &lt;link&gt;** / **Copy @import** buttons for Tailwind or React projects:

```css
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap");

h1#title {
    font-family: "Inter", sans-serif;
}
```

Fonts are downloaded by the extension and added with the FontFace API, so they also work on sites whose Content-Security-Policy blocks outside fonts (GitHub, for example), without console errors. This is why DevStyle asks for access to `fonts.googleapis.com` and `fonts.gstatic.com`; it doesn't access any other site in the background.

</details>

<details>
<summary><strong>💾 Saved Changes</strong></summary>
<br>

Your edits are saved for each page (in Chrome's extension storage, on your computer only). Reload the page, start DevStyle again, and it offers to **Re-apply** them, skip them, or **Delete** them. Re-applied changes behave like normal ones: undo, reset and copy all work. "Reset all changes on this page" also forgets the saved copy.

</details>

<details>
<summary><strong>💧 Colors & ♿ Contrast</strong></summary>
<br>

- Color fields accept `#hex`, `rgb()`, `hsl()`, color names and `transparent`. Invalid values are outlined in red.
- **Eyedropper** button picks any color on screen.
- **Page palette:** swatches of the colors the website already uses, most used first.
- **Contrast checker** under Font Color shows the WCAG ratio against the real background (including semi-transparent layers), with **AA / AAA** badges for normal or large text. If it fails, a **Use #xxxxxx** button applies the closest color that passes.

```mermaid
flowchart LR
    A[Visual Experiment] --> B[Find the correct value]
    B --> C[Copy CSS]
    C --> D[Use it in your project]
```

</details>

---

## 🎨 Interface

The panel follows the conventions of professional design tools: flat sections separated by hairlines, compact 28px controls whose borders appear on hover, units inside the fields (`240 px`), related fields side by side, one accent color, and a line-icon set instead of emoji.

- **Header:** logo, the selected element as a chip (`div.card`), and buttons to pick another element, switch theme, go compact, and close.
- **Inspect mode:** a DevStyle badge at the top of the page, and a label on the hovered element with its size.
- **Number fields:** drag the label left or right to change the value (Shift = ×10, Alt = ×0.1), or use Shift+↑/↓.
- **Themes:** Auto (follows your system), Light or Dark, from the panel header or the popup.
- Copy buttons confirm with ✓, sections open with a short animation, and all motion turns off when your system asks for reduced motion.

## ⌨️ Keyboard Shortcuts

| Shortcut (Win/Linux) | Shortcut (macOS) | Action |
|---|---|---|
| `Ctrl + Shift + E` | `Cmd + Shift + E` | Start DevStyle inspector |
| `H` | `H` | Select another element |
| `M` | `M` | Move selected element |
| `Esc` | `Esc` | Cancel the active mode |
| `Ctrl + Z` | `Cmd + Z` | Undo the last change |
| `Ctrl + Shift + Z` / `Ctrl + Y` | `Cmd + Shift + Z` | Redo |
| `Alt` + hover | `Option` + hover | Measure distances to the selected element |
| `Alt` + click | `Option` + click | Pin the measurement (`Esc` clears it) |
| `Shift` + `↑` / `↓` | `Shift` + `↑` / `↓` | Change a number field by 10 |

Letter shortcuts are ignored while you type in a field and never fire together with `Ctrl`, `Cmd` or `Alt`.

Shortcuts are designed to keep the workflow inside the webpage rather than forcing repeated mouse interaction with the extension panel.

---

## ⚡ Why DevStyle?

<table>
<tr>
<th>Traditional workflow</th>
<th>DevStyle workflow</th>
</tr>
<tr>
<td>

```mermaid
flowchart TD
    A[Browser] --> B[DevTools]
    B --> C[Find element]
    C --> D[Find CSS property]
    D --> E[Change value]
    E --> F[Look at result]
    F --> C
```

</td>
<td>

```mermaid
flowchart TD
    A[Click element] --> B[Change visually]
    B --> C[See result instantly]
    C --> D[Copy CSS]
```

</td>
</tr>
</table>

The focus is visual iteration — fewer round trips, faster answers.

---

## 🧠 Design Philosophy

| # | Principle | Description |
|---|---|---|
| 01 | **Visual first** | If a CSS value can be understood visually, make it visual. |
| 02 | **Instant feedback** | Changes should appear immediately. |
| 03 | **Less guessing** | Developers should experiment with values instead of predicting them. |
| 04 | **Keep the developer in flow** | Fewer tool switches, faster iteration. |
| 05 | **CSS remains the source** | DevStyle helps you discover values; the resulting CSS is copied into the real project. |

---

## 🛣️ Roadmap

The next major phase moves beyond individual element editing toward understanding an entire website's visual language.

### 🎨 Design System Generator — *Planned*

Scan a website and turn its existing visual patterns into a readable design-system dashboard.

```mermaid
flowchart TD
    A[Existing Website] --> B[Scan]
    B --> C[Analyze visual patterns]
    C --> D[Design System]
    D --> E[Tokens + Components + Styles]
    E --> F[Export / Improve]
```

**Planned analysis:** Colors · Typography · Spacing · Radius · Shadows · Components · Icons · Design Tokens

**Planned capabilities:**
- [ ] Website design-system overview
- [ ] Color palette extraction + usage counts
- [ ] Font-family detection & font-size scale
- [ ] Spacing and border-radius scale
- [ ] Shadow analysis
- [ ] Component detection (buttons, inputs, cards)
- [ ] Icon analysis
- [ ] CSS variable / design-token detection & visualization
- [ ] Exportable design-system CSS
- [ ] Highlight token/color usage on the page
- [ ] Edit common design values

### 🧩 Bootstrap Support — *Planned*

- [ ] Detect Bootstrap components and utility classes
- [ ] Understand Bootstrap spacing utilities
- [ ] Inspect Bootstrap typography utilities and grid structure
- [ ] Understand Bootstrap breakpoints
- [ ] Suggest Bootstrap-compatible changes

### 🚀 Other Future Improvements

- [ ] Better responsive layout inspection
- [ ] More CSS properties + CSS variable editing
- [ ] Advanced layout debugging
- [ ] Improved component hierarchy visualization
- [ ] Design-token editing
- [ ] More framework support
- [ ] Improved export tools
- [ ] Performance improvements on large webpages

> Features marked *Planned* are concepts for future releases and are **not available** in the current version.

---

## 🏗️ Project Structure

DevStyle is a **Manifest V3** Chrome extension. Source lives in `src/`; `npm run build` produces the loadable extension in `dist/`.

```
devstyle/
├── src/
│   ├── manifest.json         # Extension configuration (activeTab + scripting)
│   ├── background.js         # Injects DevStyle on demand (toolbar / Ctrl+Shift+E)
│   ├── popup.html / .css / .js
│   ├── icons/
│   └── content/              # The in-page editor, one file per feature
│       ├── build-order.json  # Order the files are joined in
│       ├── state.js          # Shared state + Shadow DOM UI root
│       ├── changes.js        # Change tracker, undo/redo, reset
│       ├── inspector.js      # Hover + click to select
│       ├── editor.js         # Panel markup
│       ├── render-properties.js, categories.js, flex.js, grid.js
│       ├── layout-inspector.js, box-model.js, move.js, resize.js
│       ├── property-inputs.js, search.js, panel-drag.js, copy-css.js
│       └── content.css       # Panel styles (loaded inside the shadow root)
├── scripts/build.mjs         # Builds dist/
├── tests/                    # Playwright end-to-end tests
└── dist/                     # Build output (not committed)
```

The content files share one scope: the build joins them in `build-order.json` order and wraps them in a single function, so nothing leaks into the page.

---

## 📥 Installation

DevStyle is not yet published on the Chrome Web Store. Build it and load it in developer mode:

1. Clone the repository and build it (needs [Node.js](https://nodejs.org) 18+):
   ```bash
   git clone https://github.com/Yashraj-sunilyadav/devstyle.git
   cd devstyle
   npm install
   npm run build
   ```
2. Open Chrome and go to `chrome://extensions`.
3. Toggle on **Developer mode** (top-right corner).
4. Click **Load unpacked** and select the **`dist/`** folder.
5. Pin the DevStyle icon and press `Ctrl+Shift+E` (`Cmd+Shift+E` on macOS) on any website to start.

After changing anything in `src/`, run `npm run build` again and click the reload icon on the DevStyle card in `chrome://extensions`.

### Development

The Google Fonts list lives in `src/content/google-fonts-data.js`. Refresh it with `npm run update-fonts` (downloads the latest [google-font-metadata](https://github.com/fontsource/google-font-metadata) data).

| Command | What it does |
|---|---|
| `npm run build` | Build the extension into `dist/` |
| `npm test` | Build, then run the end-to-end tests in Chrome |
| `npm run lint` | ESLint (including the built bundle, which catches undefined functions) |
| `npm run format` | Format with Prettier |

Tests use Playwright with a local Chrome; set `CHROME_PATH` if Chrome isn't at `/usr/bin/google-chrome`.

---

## 🤝 Contributing

Ideas, feedback, bug reports, and contributions are welcome.

1. **[Open an issue](https://github.com/Yashraj-sunilyadav/devstyle/issues/new)** — describe the problem or idea.
2. **Include repro steps** for bugs when possible.
3. **Suggest improvements** you'd like to see.
4. **Submit a pull request** if you want to contribute code. Please run `npm test` and `npm run lint` first.

---

## ⭐ Support the Project

If DevStyle is useful to you:

- ⭐ Star the repository
- 🐛 Report bugs
- 💡 Suggest features
- 🔧 Contribute code
- 📣 Share it with other frontend developers

---

## 🎨 Logo

The logo lives in [`docs/brand/`](docs/brand/) as SVG: **Mark 4** (Spark Select with a larger spark, used for the extension), **Mark 1** (the original Spark Select), **Mark 2** (Curly Spark) and **Mark 3** (Frame D). See them side by side in [`logo-marks.png`](docs/brand/logo-marks.png). To switch the extension icon, run `npm run icons -- 1` (or `2`, `3`), then `npm run build`.

## 📄 License

[MIT](LICENSE) © Yashraj Yadav

---

<div align="center">

**DevStyle — See the CSS. Change the CSS.**

Built for developers who think visually.

Developed by **Yazz**

</div>
