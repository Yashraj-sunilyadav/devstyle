// =====================================================
// TAILWIND EXPORT
//
// Turns changed CSS declarations into Tailwind classes.
// A value that matches the default theme exactly gets the
// named class (p-4, text-red-500, rounded-lg); anything else
// becomes an arbitrary value (w-[237px], text-[#1a2b3c]),
// so the output always reproduces the exact same style.
// Colour names follow the Tailwind v3 default palette.
// =====================================================

const TW_SHADES = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];

const TW_PALETTE_SOURCE = {
    slate: "f8fafc f1f5f9 e2e8f0 cbd5e1 94a3b8 64748b 475569 334155 1e293b 0f172a 020617",
    gray: "f9fafb f3f4f6 e5e7eb d1d5db 9ca3af 6b7280 4b5563 374151 1f2937 111827 030712",
    zinc: "fafafa f4f4f5 e4e4e7 d4d4d8 a1a1aa 71717a 52525b 3f3f46 27272a 18181b 09090b",
    neutral: "fafafa f5f5f5 e5e5e5 d4d4d4 a3a3a3 737373 525252 404040 262626 171717 0a0a0a",
    stone: "fafaf9 f5f5f4 e7e5e4 d6d3d1 a8a29e 78716c 57534e 44403c 292524 1c1917 0c0a09",
    red: "fef2f2 fee2e2 fecaca fca5a5 f87171 ef4444 dc2626 b91c1c 991b1b 7f1d1d 450a0a",
    orange: "fff7ed ffedd5 fed7aa fdba74 fb923c f97316 ea580c c2410c 9a3412 7c2d12 431407",
    amber: "fffbeb fef3c7 fde68a fcd34d fbbf24 f59e0b d97706 b45309 92400e 78350f 451a03",
    yellow: "fefce8 fef9c3 fef08a fde047 facc15 eab308 ca8a04 a16207 854d0e 713f12 422006",
    lime: "f7fee7 ecfccb d9f99d bef264 a3e635 84cc16 65a30d 4d7c0f 3f6212 365314 1a2e05",
    green: "f0fdf4 dcfce7 bbf7d0 86efac 4ade80 22c55e 16a34a 15803d 166534 14532d 052e16",
    emerald: "ecfdf5 d1fae5 a7f3d0 6ee7b7 34d399 10b981 059669 047857 065f46 064e3b 022c22",
    teal: "f0fdfa ccfbf1 99f6e4 5eead4 2dd4bf 14b8a6 0d9488 0f766e 115e59 134e4a 042f2e",
    cyan: "ecfeff cffafe a5f3fc 67e8f9 22d3ee 06b6d4 0891b2 0e7490 155e75 164e63 083344",
    sky: "f0f9ff e0f2fe bae6fd 7dd3fc 38bdf8 0ea5e9 0284c7 0369a1 075985 0c4a6e 082f49",
    blue: "eff6ff dbeafe bfdbfe 93c5fd 60a5fa 3b82f6 2563eb 1d4ed8 1e40af 1e3a8a 172554",
    indigo: "eef2ff e0e7ff c7d2fe a5b4fc 818cf8 6366f1 4f46e5 4338ca 3730a3 312e81 1e1b4b",
    violet: "f5f3ff ede9fe ddd6fe c4b5fd a78bfa 8b5cf6 7c3aed 6d28d9 5b21b6 4c1d95 2e1065",
    purple: "faf5ff f3e8ff e9d5ff d8b4fe c084fc a855f7 9333ea 7e22ce 6b21a8 581c87 3b0764",
    fuchsia: "fdf4ff fae8ff f5d0fe f0abfc e879f9 d946ef c026d3 a21caf 86198b 701a75 4a044e",
    pink: "fdf2f8 fce7f3 fbcfe8 f9a8d4 f472b6 ec4899 db2777 be185d 9d174d 831843 500724",
    rose: "fff1f2 ffe4e6 fecdd3 fda4af fb7185 f43f5e e11d48 be123c 9f1239 881337 4c0519",
};

// "#ef4444" -> "red-500". Where two scales share a hex
// (zinc/neutral 50), the first one listed wins.
const TW_COLOR_NAMES = (() => {
    const map = new Map([
        ["#ffffff", "white"],
        ["#000000", "black"],
    ]);

    for (const [name, hexes] of Object.entries(TW_PALETTE_SOURCE)) {
        hexes.split(" ").forEach((hex, index) => {
            const key = `#${hex}`;
            if (!map.has(key)) map.set(key, `${name}-${TW_SHADES[index]}`);
        });
    }

    return map;
})();

// Spacing scale: px value -> key (4px = 1).
const TW_SPACING = new Map([
    [0, "0"],
    [1, "px"],
    [2, "0.5"],
    [4, "1"],
    [6, "1.5"],
    [8, "2"],
    [10, "2.5"],
    [12, "3"],
    [14, "3.5"],
    [16, "4"],
    [20, "5"],
    [24, "6"],
    [28, "7"],
    [32, "8"],
    [36, "9"],
    [40, "10"],
    [44, "11"],
    [48, "12"],
    [56, "14"],
    [64, "16"],
    [80, "20"],
    [96, "24"],
    [112, "28"],
    [128, "32"],
    [144, "36"],
    [160, "40"],
    [176, "44"],
    [192, "48"],
    [208, "52"],
    [224, "56"],
    [240, "60"],
    [256, "64"],
    [288, "72"],
    [320, "80"],
    [384, "96"],
]);

const TW_FONT_SIZES = new Map([
    [12, "xs"],
    [14, "sm"],
    [16, "base"],
    [18, "lg"],
    [20, "xl"],
    [24, "2xl"],
    [30, "3xl"],
    [36, "4xl"],
    [48, "5xl"],
    [60, "6xl"],
    [72, "7xl"],
    [96, "8xl"],
    [128, "9xl"],
]);

const TW_FONT_WEIGHTS = {
    100: "thin",
    200: "extralight",
    300: "light",
    400: "normal",
    500: "medium",
    600: "semibold",
    700: "bold",
    800: "extrabold",
    900: "black",
};

const TW_RADIUS = new Map([
    [0, "none"],
    [2, "sm"],
    [4, ""],
    [6, "md"],
    [8, "lg"],
    [12, "xl"],
    [16, "2xl"],
    [24, "3xl"],
]);

const TW_LEADING = new Map([
    [12, "3"],
    [16, "4"],
    [20, "5"],
    [24, "6"],
    [28, "7"],
    [32, "8"],
    [36, "9"],
    [40, "10"],
]);

const TW_KEYWORDS = {
    display: {
        block: "block",
        "inline-block": "inline-block",
        inline: "inline",
        flex: "flex",
        "inline-flex": "inline-flex",
        grid: "grid",
        "inline-grid": "inline-grid",
        none: "hidden",
        contents: "contents",
        table: "table",
    },
    position: {
        static: "static",
        relative: "relative",
        absolute: "absolute",
        fixed: "fixed",
        sticky: "sticky",
    },
    "flex-direction": {
        row: "flex-row",
        "row-reverse": "flex-row-reverse",
        column: "flex-col",
        "column-reverse": "flex-col-reverse",
    },
    "flex-wrap": { wrap: "flex-wrap", nowrap: "flex-nowrap", "wrap-reverse": "flex-wrap-reverse" },
    "justify-content": {
        "flex-start": "justify-start",
        start: "justify-start",
        "flex-end": "justify-end",
        end: "justify-end",
        center: "justify-center",
        "space-between": "justify-between",
        "space-around": "justify-around",
        "space-evenly": "justify-evenly",
        normal: "justify-normal",
        stretch: "justify-stretch",
    },
    "align-items": {
        "flex-start": "items-start",
        start: "items-start",
        "flex-end": "items-end",
        end: "items-end",
        center: "items-center",
        baseline: "items-baseline",
        stretch: "items-stretch",
    },
    "align-content": {
        "flex-start": "content-start",
        start: "content-start",
        "flex-end": "content-end",
        end: "content-end",
        center: "content-center",
        "space-between": "content-between",
        "space-around": "content-around",
        "space-evenly": "content-evenly",
        stretch: "content-stretch",
        normal: "content-normal",
    },
    "justify-items": {
        start: "justify-items-start",
        end: "justify-items-end",
        center: "justify-items-center",
        stretch: "justify-items-stretch",
    },
    "text-align": {
        left: "text-left",
        center: "text-center",
        right: "text-right",
        justify: "text-justify",
        start: "text-start",
        end: "text-end",
    },
    "border-style": {
        solid: "border-solid",
        dashed: "border-dashed",
        dotted: "border-dotted",
        double: "border-double",
        none: "border-none",
        hidden: "border-hidden",
    },
};

// Utility prefix for each spacing-like property.
const TW_SPACING_PREFIX = {
    width: "w",
    height: "h",
    "min-width": "min-w",
    "min-height": "min-h",
    "max-width": "max-w",
    "max-height": "max-h",
    margin: "m",
    "margin-top": "mt",
    "margin-right": "mr",
    "margin-bottom": "mb",
    "margin-left": "ml",
    padding: "p",
    "padding-top": "pt",
    "padding-right": "pr",
    "padding-bottom": "pb",
    "padding-left": "pl",
    gap: "gap",
    "row-gap": "gap-y",
    "column-gap": "gap-x",
    top: "top",
    right: "right",
    bottom: "bottom",
    left: "left",
};

// Properties whose spacing scale allows a leading "-".
const TW_NEGATIVE_OK = /^(margin|top|right|bottom|left)/;

function twArbitrary(value) {
    return `[${String(value).trim().replace(/\s+/g, "_")}]`;
}

function twPx(value) {
    const match = String(value)
        .trim()
        .match(/^(-?[\d.]+)(px|rem)$/);

    if (!match) {
        return null;
    }

    const number = parseFloat(match[1]);

    return match[2] === "rem" ? number * 16 : number;
}

function twSpacingClass(prefix, value, prop) {
    const v = String(value).trim();

    if (v === "auto") return `${prefix}-auto`;
    if (v === "100%" && /^(w|h|min-w|min-h|max-w|max-h)$/.test(prefix)) return `${prefix}-full`;
    if (v === "50%" && /^(w|h)$/.test(prefix)) return `${prefix}-1/2`;
    if (v === "100vw" && prefix === "w") return "w-screen";
    if (v === "100vh" && prefix === "h") return "h-screen";
    if (v === "fit-content") return `${prefix}-fit`;
    if (v === "min-content") return `${prefix}-min`;
    if (v === "max-content") return `${prefix}-max`;

    const px = twPx(v);

    if (px !== null) {
        const negative = px < 0;
        const key = TW_SPACING.get(Math.abs(px));

        if (key !== undefined && (!negative || TW_NEGATIVE_OK.test(prop))) {
            return `${negative ? "-" : ""}${prefix}-${key}`;
        }
    }

    return `${prefix}-${twArbitrary(v)}`;
}

function twColorClass(prefix, value) {
    const color = parseColor(value);

    if (!color) {
        return `${prefix}-${twArbitrary(value)}`;
    }

    if (color.a === 0) {
        return `${prefix}-transparent`;
    }

    const hex = colorToHex(color);
    const name = TW_COLOR_NAMES.get(hex);

    if (color.a === 1) {
        return name ? `${prefix}-${name}` : `${prefix}-[${hex}]`;
    }

    // Tailwind's opacity modifier: bg-red-500/50
    const percent = Math.round(color.a * 100);

    return name
        ? `${prefix}-${name}/${percent}`
        : `${prefix}-[rgba(${color.r},${color.g},${color.b},${+color.a.toFixed(2)})]`;
}

function twClassFor(prop, value) {
    const v = String(value).trim();

    if (TW_KEYWORDS[prop]?.[v]) {
        return TW_KEYWORDS[prop][v];
    }

    if (TW_SPACING_PREFIX[prop]) {
        return twSpacingClass(TW_SPACING_PREFIX[prop], v, prop);
    }

    switch (prop) {
        case "color":
            return twColorClass("text", v);

        case "background-color":
            return twColorClass("bg", v);

        case "border-color":
            return twColorClass("border", v);

        case "font-size": {
            const px = twPx(v);
            const name = px !== null && TW_FONT_SIZES.get(px);
            return name ? `text-${name}` : `text-${twArbitrary(v)}`;
        }

        case "font-weight": {
            const name = TW_FONT_WEIGHTS[v] || (v === "bold" ? "bold" : null);
            return name ? `font-${name}` : `font-${twArbitrary(v)}`;
        }

        case "font-family": {
            // font-['Inter',sans-serif]
            const families = v.replace(/"/g, "'").replace(/\s*,\s*/g, ",");
            return `font-${twArbitrary(families)}`;
        }

        case "line-height": {
            const px = twPx(v);
            const key = px !== null && TW_LEADING.get(px);
            if (key) return `leading-${key}`;
            if (v === "1") return "leading-none";
            if (v === "normal") return "leading-normal";
            return `leading-${twArbitrary(v)}`;
        }

        case "letter-spacing":
            return v === "0px" || v === "0" ? "tracking-normal" : `tracking-${twArbitrary(v)}`;

        case "opacity": {
            const percent = Math.round(parseFloat(v) * 100);
            return Number.isFinite(percent) && percent % 5 === 0
                ? `opacity-${percent}`
                : `opacity-${twArbitrary(v)}`;
        }

        case "z-index": {
            const n = Number(v);
            if (v === "auto") return "z-auto";
            if ([0, 10, 20, 30, 40, 50].includes(n)) return `z-${n}`;
            if (Number.isInteger(n) && n < 0) return `-z-[${-n}]`;
            return `z-${twArbitrary(v)}`;
        }

        case "border-width": {
            const px = twPx(v);
            if (px === 1) return "border";
            if ([0, 2, 4, 8].includes(px)) return `border-${px}`;
            return `border-${twArbitrary(v)}`;
        }

        case "border-radius": {
            const px = twPx(v);
            if (px !== null && TW_RADIUS.has(px)) {
                const key = TW_RADIUS.get(px);
                return key ? `rounded-${key}` : "rounded";
            }
            if (px !== null && px >= 9999) return "rounded-full";
            if (v === "50%") return "rounded-full";
            return `rounded-${twArbitrary(v)}`;
        }

        case "box-shadow":
            return tailwindShadowClass(v);

        case "grid-template-columns":
        case "grid-template-rows": {
            const prefix = prop === "grid-template-columns" ? "grid-cols" : "grid-rows";
            const repeat = v.match(/^repeat\((\d+),\s*minmax\(0(px)?,\s*1fr\)\)$/);
            if (repeat) return `${prefix}-${repeat[1]}`;
            if (v === "none") return `${prefix}-none`;
            return `${prefix}-${twArbitrary(v)}`;
        }

        default:
            // Arbitrary property, e.g. [cursor:pointer]
            return `[${prop}:${v.replace(/\s+/g, "_")}]`;
    }
}

// declarations: [{ prop, value, priority }] -> "w-[120px] text-red-500"
function toTailwindClasses(declarations) {
    return declarations
        .filter(({ value }) => value)
        .map(({ prop, value, priority }) => {
            const className = twClassFor(prop, value);
            return priority ? `!${className}` : className;
        })
        .join(" ");
}
