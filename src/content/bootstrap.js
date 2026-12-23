// =====================================================
// BOOTSTRAP 5 EXPORT
//
// Turns changed declarations into Bootstrap utility classes where
// Bootstrap has one (d-flex, p-3, fw-bold, rounded-pill...). Values
// with no utility stay as an inline style, so nothing is lost.
// =====================================================

// px -> spacer number (Bootstrap's default $spacers, 1rem = 16px).
const BS_SPACERS = new Map([
    [0, "0"],
    [4, "1"],
    [8, "2"],
    [16, "3"],
    [24, "4"],
    [48, "5"],
]);

const BS_FONT_SIZES = new Map([
    [40, "1"],
    [32, "2"],
    [28, "3"],
    [24, "4"],
    [20, "5"],
    [16, "6"],
]);

const BS_RADIUS = new Map([
    [0, "rounded-0"],
    [4, "rounded-1"],
    [6, "rounded-2"],
    [8, "rounded-3"],
    [16, "rounded-4"],
    [32, "rounded-5"],
]);

const BS_KEYWORDS = {
    display: {
        none: "d-none",
        inline: "d-inline",
        "inline-block": "d-inline-block",
        block: "d-block",
        grid: "d-grid",
        "inline-grid": "d-inline-grid",
        table: "d-table",
        flex: "d-flex",
        "inline-flex": "d-inline-flex",
    },
    "flex-direction": {
        row: "flex-row",
        "row-reverse": "flex-row-reverse",
        column: "flex-column",
        "column-reverse": "flex-column-reverse",
    },
    "flex-wrap": { wrap: "flex-wrap", nowrap: "flex-nowrap", "wrap-reverse": "flex-wrap-reverse" },
    "justify-content": {
        "flex-start": "justify-content-start",
        start: "justify-content-start",
        "flex-end": "justify-content-end",
        end: "justify-content-end",
        center: "justify-content-center",
        "space-between": "justify-content-between",
        "space-around": "justify-content-around",
        "space-evenly": "justify-content-evenly",
    },
    "align-items": {
        "flex-start": "align-items-start",
        start: "align-items-start",
        "flex-end": "align-items-end",
        end: "align-items-end",
        center: "align-items-center",
        baseline: "align-items-baseline",
        stretch: "align-items-stretch",
    },
    "align-self": {
        "flex-start": "align-self-start",
        start: "align-self-start",
        "flex-end": "align-self-end",
        end: "align-self-end",
        center: "align-self-center",
        baseline: "align-self-baseline",
        stretch: "align-self-stretch",
        auto: "align-self-auto",
    },
    "align-content": {
        "flex-start": "align-content-start",
        "flex-end": "align-content-end",
        center: "align-content-center",
        "space-between": "align-content-between",
        "space-around": "align-content-around",
        stretch: "align-content-stretch",
    },
    "flex-grow": { 0: "flex-grow-0", 1: "flex-grow-1" },
    "flex-shrink": { 0: "flex-shrink-0", 1: "flex-shrink-1" },
    order: { 0: "order-0", 1: "order-1", 2: "order-2", 3: "order-3", 4: "order-4", 5: "order-5" },
    "font-weight": {
        700: "fw-bold",
        bold: "fw-bold",
        600: "fw-semibold",
        500: "fw-medium",
        400: "fw-normal",
        normal: "fw-normal",
        300: "fw-light",
        200: "fw-lighter",
    },
    "font-style": { italic: "fst-italic", normal: "fst-normal" },
    "text-align": {
        left: "text-start",
        start: "text-start",
        center: "text-center",
        right: "text-end",
        end: "text-end",
    },
    "text-transform": {
        lowercase: "text-lowercase",
        uppercase: "text-uppercase",
        capitalize: "text-capitalize",
    },
    "text-decoration": {
        underline: "text-decoration-underline",
        "line-through": "text-decoration-line-through",
        none: "text-decoration-none",
    },
    "text-decoration-line": {
        underline: "text-decoration-underline",
        "line-through": "text-decoration-line-through",
        none: "text-decoration-none",
    },
    "white-space": { nowrap: "text-nowrap", normal: "text-wrap" },
    "line-height": { 1: "lh-1", 1.25: "lh-sm", 1.5: "lh-base", 2: "lh-lg" },
    position: {
        static: "position-static",
        relative: "position-relative",
        absolute: "position-absolute",
        fixed: "position-fixed",
        sticky: "position-sticky",
    },
    overflow: {
        auto: "overflow-auto",
        hidden: "overflow-hidden",
        visible: "overflow-visible",
        scroll: "overflow-scroll",
    },
    opacity: {
        0: "opacity-0",
        0.25: "opacity-25",
        0.5: "opacity-50",
        0.75: "opacity-75",
        1: "opacity-100",
    },
    "z-index": { "-1": "z-n1", 0: "z-0", 1: "z-1", 2: "z-2", 3: "z-3" },
    visibility: { hidden: "invisible", visible: "visible" },
    "user-select": { all: "user-select-all", auto: "user-select-auto", none: "user-select-none" },
    "pointer-events": { none: "pe-none", auto: "pe-auto" },
    float: { left: "float-start", right: "float-end", none: "float-none" },
    "vertical-align": {
        baseline: "align-baseline",
        top: "align-top",
        middle: "align-middle",
        bottom: "align-bottom",
        "text-top": "align-text-top",
        "text-bottom": "align-text-bottom",
    },
    "object-fit": {
        contain: "object-fit-contain",
        cover: "object-fit-cover",
        fill: "object-fit-fill",
        "scale-down": "object-fit-scale",
        none: "object-fit-none",
    },
    "box-shadow": { none: "shadow-none" },
    border: { none: "border-0", 0: "border-0", "0px": "border-0" },
};

const BS_SIDES = { top: "t", right: "e", bottom: "b", left: "s" };

function bsPx(value) {
    const match = String(value)
        .trim()
        .match(/^(-?\d*\.?\d+)(px|rem)?$/);

    if (!match) return null;

    const number = parseFloat(match[1]);

    return match[2] === "rem" ? number * 16 : number;
}

function bsSpacer(value) {
    if (String(value).trim() === "auto") return "auto";

    const px = bsPx(value);

    return px === null ? null : (BS_SPACERS.get(px) ?? null);
}

// margin / padding: shorthand with 1-4 values or a single side.
function bsSpacingClasses(prop, value) {
    const letter = prop.startsWith("margin") ? "m" : "p";
    const side = prop.split("-")[1];

    if (side) {
        const size = bsSpacer(value);
        return size && !(letter === "p" && size === "auto")
            ? [`${letter}${BS_SIDES[side]}-${size}`]
            : null;
    }

    const parts = value.trim().split(/\s+/);
    const [top, right = top, bottom = top, left = right] = parts.map(bsSpacer);

    if ([top, right, bottom, left].some((size) => !size || (letter === "p" && size === "auto"))) {
        return null;
    }

    if (top === right && right === bottom && bottom === left) return [`${letter}-${top}`];
    if (top === bottom && left === right) return [`${letter}y-${top}`, `${letter}x-${left}`];

    return [
        `${letter}t-${top}`,
        `${letter}e-${right}`,
        `${letter}b-${bottom}`,
        `${letter}s-${left}`,
    ];
}

function bsSizeClass(prop, value) {
    const v = String(value).trim();
    const prefix = { width: "w", height: "h", "max-width": "mw", "max-height": "mh" }[prop];

    if (!prefix) return null;
    if (/^(25|50|75|100)%$/.test(v) && (prefix === "w" || prefix === "h"))
        return `${prefix}-${parseInt(v)}`;
    if (v === "auto" && (prefix === "w" || prefix === "h")) return `${prefix}-auto`;
    if (v === "100%" && (prefix === "mw" || prefix === "mh")) return `${prefix}-100`;
    if (v === "100vw" && prop === "width") return "vw-100";
    if (v === "100vh" && prop === "height") return "vh-100";
    if (v === "100vh" && prop === "min-height") return "min-vh-100";

    return null;
}

function bsColorClass(prop, value) {
    const parsed = parseColor(value);
    const hex = parsed ? colorToHex(parsed) : "";
    const v = String(value).trim().toLowerCase();

    if (prop === "color") {
        if (hex === "#ffffff" || v === "white") return "text-white";
        if (hex === "#000000" || v === "black") return "text-black";
    }

    if (prop === "background-color" || prop === "background") {
        if (hex === "#ffffff" || v === "white") return "bg-white";
        if (hex === "#000000" || v === "black") return "bg-black";
        if (v === "transparent") return "bg-transparent";
    }

    return null;
}

function bsClassesFor(prop, value) {
    const v = String(value).trim();
    const keyword = BS_KEYWORDS[prop];

    if (keyword) {
        const key = /^-?\d*\.?\d+$/.test(v) ? String(parseFloat(v)) : v.toLowerCase();
        if (keyword[key]) return [keyword[key]];
    }

    if (/^(margin|padding)(-(top|right|bottom|left))?$/.test(prop))
        return bsSpacingClasses(prop, v);

    if (prop === "gap" || prop === "row-gap" || prop === "column-gap") {
        const size = bsSpacer(v);
        const name = { gap: "gap", "row-gap": "row-gap", "column-gap": "column-gap" }[prop];
        return size && size !== "auto" ? [`${name}-${size}`] : null;
    }

    if (prop === "font-size") {
        const size = BS_FONT_SIZES.get(bsPx(v));
        return size ? [`fs-${size}`] : null;
    }

    if (prop === "border-radius") {
        if (v === "50%") return ["rounded-circle"];
        const px = bsPx(v);
        if (px !== null && px >= 999) return ["rounded-pill"];
        return BS_RADIUS.has(px) ? [BS_RADIUS.get(px)] : null;
    }

    if (["top", "right", "bottom", "left"].includes(prop) && /^(0|0px|50%|100%)$/.test(v)) {
        const name = { top: "top", bottom: "bottom", left: "start", right: "end" }[prop];
        return [`${name}-${v === "0px" ? "0" : parseInt(v)}`];
    }

    const size = bsSizeClass(prop, v);
    if (size) return [size];

    const color = bsColorClass(prop, v);
    if (color) return [color];

    return null;
}

// declarations: [{ prop, value, priority }] ->
// { classes: [...], rest: [{ prop, value }] }
// Joins longhands back into shorthands Bootstrap has utilities
// for: four padding sides -> padding, four corners -> border-radius,
// row-gap + column-gap -> gap.
function collapseLonghands(declarations, { joinUnequal = true } = {}) {
    const map = new Map(declarations.filter((d) => d.value).map((d) => [d.prop, d.value]));
    const groups = [
        ["padding", ["padding-top", "padding-right", "padding-bottom", "padding-left"]],
        ["margin", ["margin-top", "margin-right", "margin-bottom", "margin-left"]],
        [
            "border-radius",
            [
                "border-top-left-radius",
                "border-top-right-radius",
                "border-bottom-right-radius",
                "border-bottom-left-radius",
            ],
        ],
        ["gap", ["row-gap", "column-gap"]],
    ];

    for (const [shorthand, longhands] of groups) {
        if (!longhands.every((prop) => map.has(prop))) continue;

        const values = longhands.map((prop) => map.get(prop));

        if (shorthand === "border-radius" || shorthand === "gap") {
            if (new Set(values).size !== 1) continue;
            map.set(shorthand, values[0]);
        } else if (new Set(values).size === 1) {
            map.set(shorthand, values[0]);
        } else if (joinUnequal) {
            map.set(shorthand, values.join(" "));
        } else {
            continue;
        }

        longhands.forEach((prop) => map.delete(prop));
    }

    return [...map].map(([prop, value]) => ({ prop, value }));
}

function toBootstrapClasses(declarations) {
    const classes = [];
    const rest = [];

    for (const { prop, value } of collapseLonghands(declarations)) {
        if (!value) continue;

        const found = bsClassesFor(prop, value);

        if (found) classes.push(...found);
        else rest.push({ prop, value: prettyValue(value) });
    }

    return { classes: [...new Set(classes)], rest };
}

function buildBootstrapExport(element, withContext) {
    const changed = getChangedProperties(element).filter(({ value }) => value);
    const states = groupStateChanges(element);

    if (!changed.length && !Object.keys(states).length) {
        return "";
    }

    const { classes, rest } = toBootstrapClasses(changed);
    const lines = [];

    if (classes.length) lines.push(`class="${classes.join(" ")}"`);
    if (rest.length)
        lines.push(`style="${rest.map(({ prop, value }) => `${prop}: ${value}`).join("; ")}"`);

    // Bootstrap has no hover/focus utilities.
    for (const [state, declarations] of Object.entries(states)) {
        const css = declarations
            .map(({ prop, value }) => `${prop}: ${prettyValue(value)};`)
            .join(" ");
        lines.push(
            `<!-- :${state} has no Bootstrap utilities. Add to your CSS: ${getUniqueSelector(element)}:${state} { ${css} } -->`,
        );
    }

    const body = lines.join("\n");

    return withContext ? `<!-- ${getUniqueSelector(element)} -->\n${body}` : body;
}
