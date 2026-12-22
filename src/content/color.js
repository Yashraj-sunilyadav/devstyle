// =====================================================
// COLOR HELPERS
// Shared by the color fields, page palette, contrast
// checker and Tailwind export.
// =====================================================

let colorCanvasContext = null;

// Parses any CSS color the browser understands (hex, rgb(),
// hsl(), names, ...) into { r, g, b, a }, or null if invalid.
function parseColor(value) {
    if (!value || typeof value !== "string") {
        return null;
    }

    const text = value.trim();

    if (text === "transparent") {
        return { r: 0, g: 0, b: 0, a: 0 };
    }

    // Computed styles are always rgb()/rgba(), so handle them directly.
    const rgbMatch = text.match(
        /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i,
    );

    if (rgbMatch) {
        let alpha = rgbMatch[4] === undefined ? 1 : parseFloat(rgbMatch[4]);

        if (rgbMatch[4]?.endsWith("%")) {
            alpha /= 100;
        }

        return {
            r: Math.round(parseFloat(rgbMatch[1])),
            g: Math.round(parseFloat(rgbMatch[2])),
            b: Math.round(parseFloat(rgbMatch[3])),
            a: alpha,
        };
    }

    if (!CSS.supports("color", text)) {
        return null;
    }

    // Let the canvas normalise names, hsl(), short hex and so on.
    if (!colorCanvasContext) {
        colorCanvasContext = document.createElement("canvas").getContext("2d");
    }

    colorCanvasContext.fillStyle = "#000000";
    colorCanvasContext.fillStyle = text;

    const normalised = colorCanvasContext.fillStyle;

    if (normalised.startsWith("#")) {
        return {
            r: parseInt(normalised.slice(1, 3), 16),
            g: parseInt(normalised.slice(3, 5), 16),
            b: parseInt(normalised.slice(5, 7), 16),
            a: 1,
        };
    }

    return parseColor(normalised);
}

function colorToHex({ r, g, b }) {
    return "#" + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
}

// Text to show in a color field for a computed value.
function formatColorForField(value) {
    const color = parseColor(value);

    if (!color) {
        return value || "";
    }

    if (color.a === 0) {
        return "transparent";
    }

    if (color.a < 1) {
        return `rgba(${color.r}, ${color.g}, ${color.b}, ${+color.a.toFixed(2)})`;
    }

    return colorToHex(color);
}

// =====================================================
// CONTRAST (WCAG 2.x)
// =====================================================

function relativeLuminance({ r, g, b }) {
    const channel = (value) => {
        const c = value / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };

    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(foreground, background) {
    const l1 = relativeLuminance(foreground);
    const l2 = relativeLuminance(background);

    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Paints a semi-transparent color over an opaque one.
function blendColors(top, bottom) {
    const a = top.a;

    return {
        r: top.r * a + bottom.r * (1 - a),
        g: top.g * a + bottom.g * (1 - a),
        b: top.b * a + bottom.b * (1 - a),
        a: 1,
    };
}

// =====================================================
// HSL (for contrast fixes)
// =====================================================

function rgbToHsl({ r, g, b }) {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;

    if (max === min) {
        return { h: 0, s: 0, l };
    }

    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    let h;

    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;

    return { h: h / 6, s, l };
}

function hslToRgb({ h, s, l }) {
    if (s === 0) {
        const v = Math.round(l * 255);
        return { r: v, g: v, b: v, a: 1 };
    }

    const hueToChannel = (p, q, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;

    return {
        r: Math.round(hueToChannel(p, q, h + 1 / 3) * 255),
        g: Math.round(hueToChannel(p, q, h) * 255),
        b: Math.round(hueToChannel(p, q, h - 1 / 3) * 255),
        a: 1,
    };
}

// Closest color to `foreground` (same hue and saturation, only
// lightness changes) that reaches `target` contrast on `background`.
function suggestContrastFix(foreground, background, target) {
    const hsl = rgbToHsl(foreground);
    const backgroundIsDark = relativeLuminance(background) < 0.18;

    // Try the natural direction first (lighter text on dark
    // backgrounds, darker on light ones), then the other one.
    for (const direction of backgroundIsDark ? [1, -1] : [-1, 1]) {
        for (let step = 1; step <= 100; step++) {
            const l = hsl.l + (direction * step) / 100;

            if (l < 0 || l > 1) {
                break;
            }

            const candidate = hslToRgb({ ...hsl, l });

            if (contrastRatio(candidate, background) >= target) {
                return candidate;
            }
        }
    }

    return null;
}
