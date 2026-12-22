// =====================================================
// BOX-SHADOW PARSING
// Shared by the shadow builder and the Tailwind export.
// A layer: { inset, x, y, blur, spread, color: {r,g,b,a} }
// =====================================================

const SHADOW_PRESETS = {
    none: "none",
    soft: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
    card: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)",
    floating: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
    inner: "inset 0 2px 4px 0 rgba(0, 0, 0, 0.05)",
    glow: "0 0 0 1px rgba(59, 130, 246, 0.3), 0 0 24px 4px rgba(59, 130, 246, 0.35)",
};

// Tailwind v3 default theme.
const TW_SHADOWS = {
    "shadow-sm": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    shadow: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
    "shadow-md": "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    "shadow-lg": "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
    "shadow-xl": "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
    "shadow-2xl": "0 25px 50px -12px rgb(0 0 0 / 0.25)",
    "shadow-inner": "inset 0 2px 4px 0 rgb(0 0 0 / 0.05)",
    "shadow-none": "none",
};

// Splits on commas that are not inside parentheses.
function splitTopLevel(value, separator = ",") {
    const parts = [];
    let depth = 0;
    let current = "";

    for (const char of value) {
        if (char === "(") depth++;
        if (char === ")") depth--;

        if (char === separator && depth === 0) {
            parts.push(current.trim());
            current = "";
        } else {
            current += char;
        }
    }

    if (current.trim()) parts.push(current.trim());

    return parts;
}

function parseShadow(value) {
    const text = String(value || "").trim();

    if (!text || text === "none") {
        return [];
    }

    return splitTopLevel(text).map((layerText) => {
        const tokens = splitTopLevel(layerText, " ").filter(Boolean);
        const lengths = [];
        let color = null;
        let inset = false;

        for (const token of tokens) {
            if (token === "inset") {
                inset = true;
            } else if (/^-?[\d.]+(px)?$/.test(token)) {
                lengths.push(parseFloat(token));
            } else {
                color = parseColor(token) || color;
            }
        }

        const [x = 0, y = 0, blur = 0, spread = 0] = lengths;

        return { inset, x, y, blur, spread, color: color || { r: 0, g: 0, b: 0, a: 1 } };
    });
}

function formatShadowColor({ r, g, b, a }) {
    return a === 1 ? colorToHex({ r, g, b }) : `rgba(${r}, ${g}, ${b}, ${+a.toFixed(3)})`;
}

function serializeShadow(layers) {
    if (!layers.length) {
        return "none";
    }

    return layers
        .map(
            ({ inset, x, y, blur, spread, color }) =>
                `${inset ? "inset " : ""}${x}px ${y}px ${blur}px ${spread}px ${formatShadowColor(color)}`,
        )
        .join(", ");
}

// Same shadow regardless of how it's written.
function shadowKey(value) {
    return parseShadow(value)
        .map(
            ({ inset, x, y, blur, spread, color: c }) =>
                `${inset}|${x},${y},${blur},${spread}|${c.r},${c.g},${c.b},${+c.a.toFixed(3)}`,
        )
        .join(";");
}

function tailwindShadowClass(value) {
    const key = shadowKey(value);

    for (const [className, preset] of Object.entries(TW_SHADOWS)) {
        if (shadowKey(preset) === key) {
            return className;
        }
    }

    return `shadow-[${String(value).trim().replace(/,\s+/g, ",").replace(/\s+/g, "_")}]`;
}
