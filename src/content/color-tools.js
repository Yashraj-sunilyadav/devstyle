// =====================================================
// COLOR TOOLS
// - Eyedropper: pick any color on screen
// - Page palette: swatches of colors this site already uses
// - Contrast checker: WCAG ratio for the text color, with
//   AA / AAA badges and a one-click fix
// =====================================================

const PALETTE_SIZE = 12;

const PALETTE_SCAN_LIMIT = 2500;

const PALETTE_CACHE_MS = 10000;

let paletteCache = null;

const EYEDROPPER_ICON = `
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m2 22 1-1h3l9-9"/>
        <path d="M3 21v-3l9-9"/>
        <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>
    </svg>
`;

// =====================================================
// RENDER
// =====================================================

function renderColorField(element, property, value) {
    const hex = colorToHex(parseColor(value) || { r: 0, g: 0, b: 0 });

    const eyedropper = window.EyeDropper
        ? `<button type="button" class="devstyle-eyedropper" data-eyedropper="${property.property}"
               title="Pick a color from the screen" aria-label="Pick ${escapeAttribute(property.label)} from the screen">
               ${EYEDROPPER_ICON}
           </button>`
        : "";

    return `
        <div class="devstyle-field devstyle-color-field" data-property-name="${property.label.toLowerCase()}">
            <label>${property.label}</label>

            <div class="devstyle-input-row">
                <input type="color" value="${hex}" data-color-property="${property.property}"
                    aria-label="${escapeAttribute(property.label)}">
                <input type="text" value="${escapeAttribute(formatColorForField(value))}"
                    data-color-text="${property.property}" spellcheck="false"
                    placeholder="#hex, rgb(), hsl() or name">
                ${eyedropper}
            </div>

            <div class="devstyle-swatches" data-swatches="${property.property}"
                aria-label="Colors used on this page"></div>
        </div>
    `;
}

// =====================================================
// SETUP (after the panel is rendered)
// =====================================================

function setupColorTools(element) {
    panel.querySelectorAll("[data-eyedropper]").forEach((button) => {
        button.addEventListener("click", () =>
            pickColorFromScreen(element, button.dataset.eyedropper),
        );
    });

    const containers = panel.querySelectorAll("[data-swatches]");

    if (containers.length) {
        const palette = getPagePalette();

        containers.forEach((container) => renderSwatches(element, container, palette));
    }

    const colorField = panel.querySelector('[data-color-text="color"]')?.closest(".devstyle-field");

    if (colorField) {
        const contrast = document.createElement("div");

        contrast.id = "devstyle-contrast";
        contrast.className = "devstyle-contrast";

        colorField.insertAdjacentElement("afterend", contrast);
    }

    updateContrast();
}

// Sets a color from any of the tools and keeps both inputs in sync.
function applyColor(element, cssProperty, value) {
    applyStyle(element, { [cssProperty]: value }, `input:${cssProperty}`);

    syncColorField(element, cssProperty);
}

function syncColorField(element, cssProperty) {
    const computed = getComputedStyle(element)[cssProperty];
    const color = parseColor(computed);

    const textInput = panel?.querySelector(`[data-color-text="${cssProperty}"]`);
    const colorInput = panel?.querySelector(`[data-color-property="${cssProperty}"]`);

    if (textInput && textInput !== uiRoot?.activeElement) {
        textInput.value = formatColorForField(computed);
    }

    if (colorInput && color) {
        colorInput.value = colorToHex(color);
    }
}

// =====================================================
// EYEDROPPER
// =====================================================

async function pickColorFromScreen(element, cssProperty) {
    if (!window.EyeDropper) {
        setStatus("Your browser doesn't support the eyedropper");
        return;
    }

    try {
        const result = await new window.EyeDropper().open();

        applyColor(element, cssProperty, result.sRGBHex);

        setStatus(`Picked ${result.sRGBHex}`);
    } catch {
        // Cancelled with Esc.
    }
}

// =====================================================
// PAGE PALETTE
// =====================================================

function getPagePalette() {
    if (paletteCache && Date.now() - paletteCache.time < PALETTE_CACHE_MS) {
        return paletteCache.colors;
    }

    const counts = new Map();

    const add = (value) => {
        const color = parseColor(value);

        if (!color || color.a === 0) {
            return;
        }

        const key = formatColorForField(value);

        counts.set(key, (counts.get(key) || 0) + 1);
    };

    const elements = document.body ? document.body.querySelectorAll("*") : [];

    let scanned = 0;

    for (const node of elements) {
        if (scanned++ >= PALETTE_SCAN_LIMIT) {
            break;
        }

        if (isDevStyleUI(node)) {
            continue;
        }

        const styles = getComputedStyle(node);

        if (styles.display === "none" || styles.visibility === "hidden") {
            continue;
        }

        add(styles.backgroundColor);

        if (hasOwnText(node)) {
            add(styles.color);
        }

        if (parseFloat(styles.borderTopWidth) > 0 && styles.borderTopStyle !== "none") {
            add(styles.borderTopColor);
        }
    }

    const colors = [...counts]
        .sort((a, b) => b[1] - a[1])
        .slice(0, PALETTE_SIZE)
        .map(([value, count]) => ({ value, count }));

    paletteCache = { time: Date.now(), colors };

    return colors;
}

function hasOwnText(node) {
    for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && child.textContent.trim()) {
            return true;
        }
    }

    return false;
}

function renderSwatches(element, container, palette) {
    const cssProperty = container.dataset.swatches;

    container.innerHTML = palette
        .map(
            ({ value, count }) => `
                <button type="button" class="devstyle-swatch" data-swatch="${escapeAttribute(value)}"
                    data-swatch-color="${escapeAttribute(value)}"
                    title="${escapeAttribute(value)} · used ${count} time${count === 1 ? "" : "s"}"
                    aria-label="Use ${escapeAttribute(value)}"></button>
            `,
        )
        .join("");

    paintSwatches(container);

    container.querySelectorAll("[data-swatch]").forEach((swatch) => {
        swatch.addEventListener("click", () =>
            applyColor(element, cssProperty, swatch.dataset.swatch),
        );
    });
}

// =====================================================
// CONTRAST CHECKER
// =====================================================

// The color actually behind the element's text: blends the
// background colors of the element and its ancestors, on top
// of white (the browser's default canvas).
function getEffectiveBackground(element) {
    const layers = [];
    let hasImage = false;
    let node = element;

    while (node && node.nodeType === Node.ELEMENT_NODE) {
        const styles = getComputedStyle(node);
        const color = parseColor(styles.backgroundColor);

        if (styles.backgroundImage && styles.backgroundImage !== "none") {
            hasImage = true;
        }

        if (color && color.a > 0) {
            layers.push(color);

            if (color.a === 1) {
                break;
            }
        }

        node = node.parentElement;
    }

    let result = { r: 255, g: 255, b: 255, a: 1 };

    for (const layer of layers.reverse()) {
        result = blendColors(layer, result);
    }

    return { color: result, hasImage };
}

function getContrastInfo(element) {
    const styles = getComputedStyle(element);
    const { color: background, hasImage } = getEffectiveBackground(element);

    let foreground = parseColor(styles.color);

    if (!foreground) {
        return null;
    }

    if (foreground.a < 1) {
        foreground = blendColors(foreground, background);
    }

    const fontSize = parseFloat(styles.fontSize) || 16;
    const fontWeight = parseInt(styles.fontWeight, 10) || 400;

    // WCAG "large text": 24px, or 18.66px (14pt) when bold.
    const large = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);

    return {
        ratio: contrastRatio(foreground, background),
        foreground,
        background,
        hasImage,
        large,
        aa: large ? 3 : 4.5,
        aaa: large ? 4.5 : 7,
    };
}

function updateContrast() {
    const box = uiById("devstyle-contrast");

    if (!box || !selectedElement) {
        return;
    }

    const info = getContrastInfo(selectedElement);

    if (!info) {
        box.innerHTML = "";
        return;
    }

    const passAA = info.ratio >= info.aa;
    const passAAA = info.ratio >= info.aaa;

    const badge = (label, pass, needed) => `
        <span class="devstyle-contrast-badge ${pass ? "is-pass" : "is-fail"}"
            title="${label} needs ${needed}:1 for ${info.large ? "large" : "normal"} text">
            ${label} ${pass ? "✓" : "✗"}
        </span>
    `;

    // Suggest a fix for the first level that fails.
    const target = !passAA ? info.aa : !passAAA ? info.aaa : null;
    const fix = target ? suggestContrastFix(info.foreground, info.background, target) : null;
    const fixHex = fix ? colorToHex(fix) : null;

    box.innerHTML = `
        <div class="devstyle-contrast-row">
            <span class="devstyle-contrast-label">Contrast</span>
            <span class="devstyle-contrast-ratio">${info.ratio.toFixed(2)}:1</span>
            ${badge("AA", passAA, info.aa)}
            ${badge("AAA", passAAA, info.aaa)}
        </div>

        <div class="devstyle-contrast-note">
            On <span class="devstyle-contrast-chip" data-swatch-color="${colorToHex(info.background)}"></span>
            ${colorToHex(info.background)} · ${info.large ? "large" : "normal"} text
            ${info.hasImage ? " · background image: check by eye" : ""}
        </div>

        ${
            fixHex
                ? `<button type="button" class="devstyle-contrast-fix" data-contrast-fix="${fixHex}">
                       <span class="devstyle-contrast-chip" data-swatch-color="${fixHex}"></span>
                       Use ${fixHex} to pass ${target === info.aa ? "AA" : "AAA"}
                   </button>`
                : ""
        }
    `;

    paintSwatches(box);

    box.querySelector("[data-contrast-fix]")?.addEventListener("click", (event) => {
        const hex = event.currentTarget.dataset.contrastFix;

        applyColor(selectedElement, "color", hex);

        setStatus(`Text color set to ${hex}`);
    });
}

// Colors are set through CSSOM rather than style="" attributes in
// the HTML, which a strict Content-Security-Policy would block.
function paintSwatches(root) {
    root.querySelectorAll("[data-swatch-color]").forEach((node) => {
        node.style.setProperty("--swatch", node.dataset.swatchColor);
    });
}
