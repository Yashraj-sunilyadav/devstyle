// =====================================================
// DESIGN SYSTEM
//
// Reads the page as it's drawn and writes down its design
// language: colors by role (with the action colors of buttons
// and links), fonts and the type scale, spacing, radius, shadows,
// icons, the page skeleton (sections, containers, grids),
// breakpoints and component styles.
//
// Exports:
// - DESIGN.md: written for an AI to build pages in this style
// - tokens.json, variables.css, tailwind.config.js
// - a preview window to look at it
// =====================================================

const DS_MAX_ELEMENTS = 5000;

// ---------- helpers ----------

function dsHex(value) {
    const color = parseColor(value);

    if (!color || color.a === 0) return null;

    const hex = colorToHex(color);

    return color.a < 1
        ? `${hex}${Math.round(color.a * 255)
              .toString(16)
              .padStart(2, "0")}`
        : hex;
}

function dsLuminance(hex) {
    const color = parseColor(hex);
    if (!color) return 0;
    const channel = (c) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

function dsSaturation(hex) {
    const color = parseColor(hex);
    if (!color) return 0;
    const max = Math.max(color.r, color.g, color.b);
    const min = Math.min(color.r, color.g, color.b);
    return max === 0 ? 0 : (max - min) / max;
}

function dsCount(map, key, weight = 1) {
    if (key === null || key === undefined || key === "") return;
    map.set(key, (map.get(key) || 0) + weight);
}

function dsTop(map, limit = Infinity) {
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

function dsPx(value) {
    const number = parseFloat(value);
    return Number.isNaN(number) ? null : Math.round(number * 100) / 100;
}

function dsIsVisible(element, style, rect) {
    return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        Number(style.opacity) > 0.05
    );
}

function dsFirstFamily(value) {
    return value
        .split(",")[0]
        .trim()
        .replace(/^["']|["']$/g, "");
}

function dsSelectorFor(element) {
    try {
        return getUniqueSelector(element);
    } catch {
        return element.tagName.toLowerCase();
    }
}

// ---------- collect ----------

function collectDesignSystem() {
    const elements = [...document.body.getElementsByTagName("*")]
        .filter((element) => !isDevStyleUI(element))
        .slice(0, DS_MAX_ELEMENTS);

    const viewport = document.documentElement.clientWidth;
    const pageBackground =
        dsHex(getComputedStyle(document.body).backgroundColor) ||
        dsHex(getComputedStyle(document.documentElement).backgroundColor) ||
        "#ffffff";

    const textColors = new Map();
    const backgrounds = new Map();
    const borderColors = new Map();
    const families = new Map();
    const sizes = new Map();
    const weights = new Map();
    const spacing = new Map();
    const radii = new Map();
    const shadows = new Map();
    const borderWidths = new Map();
    const iconSizes = new Map();
    const iconColors = new Map();
    const iconStyles = { stroke: 0, fill: 0 };
    const iconLibraries = new Map();
    const containers = new Map();
    const grids = [];
    const buttons = [];
    const inputs = [];
    const cards = [];
    const links = [];
    let iconCount = 0;

    for (const element of elements) {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();

        if (!dsIsVisible(element, style, rect)) continue;

        const tag = element.tagName.toLowerCase();
        const area = rect.width * rect.height;
        const hasOwnText = [...element.childNodes].some(
            (node) => node.nodeType === 3 && node.textContent.trim(),
        );

        // Colors
        if (hasOwnText) {
            dsCount(
                textColors,
                dsHex(style.color),
                Math.min(element.textContent.trim().length, 400),
            );
            dsCount(families, dsFirstFamily(style.fontFamily), 1);
            dsCount(sizes, dsPx(style.fontSize), 1);
            dsCount(weights, style.fontWeight, 1);
        }

        const background = dsHex(style.backgroundColor);
        if (background) dsCount(backgrounds, background, area);

        for (const side of ["Top", "Right", "Bottom", "Left"]) {
            const width = dsPx(style[`border${side}Width`]);
            if (width && style[`border${side}Style`] !== "none") {
                dsCount(borderColors, dsHex(style[`border${side}Color`]), 1);
                dsCount(borderWidths, width, 1);
            }
        }

        // Spacing, radius, shadow
        for (const prop of [
            "paddingTop",
            "paddingRight",
            "paddingBottom",
            "paddingLeft",
            "marginTop",
            "marginBottom",
            "rowGap",
            "columnGap",
        ]) {
            const px = dsPx(style[prop]);
            if (px && px > 0 && px <= 160) dsCount(spacing, px, 1);
        }

        const radius = dsPx(style.borderTopLeftRadius);
        if (radius && radius > 0)
            dsCount(
                radii,
                radius >= 999 || style.borderTopLeftRadius.endsWith("%") ? 9999 : radius,
                1,
            );

        if (style.boxShadow && style.boxShadow !== "none") dsCount(shadows, style.boxShadow, 1);

        // Icons
        if (
            tag === "svg" &&
            !element.parentElement?.closest("svg") &&
            rect.width <= 64 &&
            rect.height <= 64
        ) {
            iconCount++;
            dsCount(iconSizes, `${Math.round(rect.width)}×${Math.round(rect.height)}`, 1);

            const shape =
                element.querySelector("path, circle, rect, line, polyline, polygon") || element;
            const shapeStyle = getComputedStyle(shape);
            const stroked = shapeStyle.stroke !== "none" && dsPx(shapeStyle.strokeWidth) > 0;
            const filled = shapeStyle.fill !== "none";

            if (stroked && !filled) iconStyles.stroke++;
            else iconStyles.fill++;

            dsCount(
                iconColors,
                dsHex(stroked && !filled ? shapeStyle.stroke : shapeStyle.fill) ||
                    dsHex(style.color),
                1,
            );
        }

        const className =
            typeof element.className === "string"
                ? element.className
                : element.getAttribute("class") || "";
        for (const [pattern, name] of [
            [/\blucide\b/, "Lucide"],
            [/\bfa[srlbd]?\b|\bfa-/, "Font Awesome"],
            [/material-(icons|symbols)/, "Material Icons / Symbols"],
            [/\bbi-/, "Bootstrap Icons"],
            [/\bheroicon/, "Heroicons"],
            [/\bfeather\b/, "Feather"],
            [/\bph-|\bph\b/, "Phosphor"],
            [/\btabler-icon/, "Tabler Icons"],
            [/\bri-/, "Remix Icon"],
        ]) {
            if (pattern.test(className)) dsCount(iconLibraries, name, 1);
        }

        // Containers: centered blocks narrower than the page.
        const marginLeft = rect.left;
        const marginRight = viewport - rect.right;
        if (
            rect.width < viewport - 40 &&
            rect.width >= 600 &&
            Math.abs(marginLeft - marginRight) < 4 &&
            element.children.length > 0 &&
            style.display !== "inline"
        ) {
            const maxWidth =
                style.maxWidth !== "none" ? style.maxWidth : `${Math.round(rect.width)}px`;
            dsCount(containers, maxWidth, 1);
        }

        // Grids and multi-column rows
        if (
            (style.display === "grid" || style.display === "inline-grid") &&
            element.children.length > 1
        ) {
            const columns = style.gridTemplateColumns.split(" ").filter(Boolean).length;
            grids.push({
                element,
                kind: "grid",
                columns,
                gap: style.columnGap,
                template: style.gridTemplateColumns,
            });
        } else if (
            (style.display === "flex" || style.display === "inline-flex") &&
            style.flexDirection.startsWith("row")
        ) {
            const visibleChildren = [...element.children].filter(
                (child) => child.getBoundingClientRect().width > 0,
            );
            if (visibleChildren.length >= 2 && rect.width > 300) {
                grids.push({
                    element,
                    kind: "flex",
                    columns: visibleChildren.length,
                    gap: style.columnGap,
                    template: style.justifyContent,
                });
            }
        }

        // Components
        const isButton =
            tag === "button" ||
            element.getAttribute("role") === "button" ||
            (tag === "input" && ["submit", "button"].includes(element.type)) ||
            (tag === "a" &&
                (background || /\b(btn|button|cta)\b/i.test(className)) &&
                dsPx(style.paddingLeft) >= 8);

        if (isButton && rect.width < 500 && rect.height < 120) {
            buttons.push(element);
        } else if (
            (tag === "input" &&
                ![
                    "checkbox",
                    "radio",
                    "hidden",
                    "submit",
                    "button",
                    "range",
                    "color",
                    "file",
                ].includes(element.type)) ||
            tag === "textarea" ||
            tag === "select"
        ) {
            inputs.push(element);
        } else if (tag === "a" && hasOwnText) {
            links.push(element);
        }

        const card =
            rect.width >= 160 &&
            rect.width < viewport * 0.8 &&
            rect.height >= 80 &&
            dsPx(style.paddingTop) >= 12 &&
            (radius > 0 || (style.boxShadow && style.boxShadow !== "none")) &&
            (background !== pageBackground ||
                style.boxShadow !== "none" ||
                dsPx(style.borderTopWidth) > 0);
        if (card && cards.length < 60) cards.push(element);
    }

    return {
        meta: collectMeta(pageBackground),
        colors: analyzeColors({
            textColors,
            backgrounds,
            borderColors,
            pageBackground,
            buttons,
            links,
            iconColors,
        }),
        typography: analyzeTypography({ families, sizes, weights }),
        spacing: analyzeSpacing(spacing),
        radius: dsTop(radii, 8)
            .map(([value, count]) => ({ value: value === 9999 ? "9999px" : `${value}px`, count }))
            .sort((a, b) => parseFloat(a.value) - parseFloat(b.value)),
        shadows: dsTop(shadows, 5).map(([value, count]) => ({ value, count })),
        borders: dsTop(borderWidths, 4).map(([value, count]) => ({ value: `${value}px`, count })),
        icons: {
            count: iconCount,
            style: iconCount
                ? iconStyles.stroke > iconStyles.fill
                    ? "outline (stroked)"
                    : "solid (filled)"
                : "",
            sizes: dsTop(iconSizes, 5).map(([value, count]) => ({ value, count })),
            colors: dsTop(iconColors, 6).map(([value, count]) => ({ value, count })),
            libraries: dsTop(iconLibraries, 3).map(([name]) => name),
        },
        layout: analyzeLayout({ containers, grids, viewport }),
        breakpoints: collectBreakpoints(),
        components: {
            buttons: componentVariants(buttons, 4),
            inputs: componentVariants(inputs, 2),
            cards: componentVariants(cards, 3),
            links: componentVariants(links, 2),
        },
        variables: collectCSSVariables(),
    };
}

function collectMeta(pageBackground) {
    const description = document.querySelector('meta[name="description"]')?.content || "";
    const themeColor = document.querySelector('meta[name="theme-color"]')?.content || "";

    return {
        title: document.title,
        url: location.href,
        host: location.hostname.replace(/^www\./, ""),
        description,
        themeColor,
        theme: dsLuminance(pageBackground) < 0.25 ? "dark" : "light",
        capturedAt: new Date().toLocaleDateString("en-CA"),
        viewport: `${document.documentElement.clientWidth}×${window.innerHeight}`,
        lang: document.documentElement.lang || "",
    };
}

function dsContrast(a, b) {
    const [x, y] = [dsLuminance(a), dsLuminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
}

function analyzeColors({
    textColors,
    backgrounds,
    borderColors,
    pageBackground,
    buttons,
    links,
    iconColors,
}) {
    const textTop = dsTop(textColors, 6);
    const bgTop = dsTop(backgrounds, 8);
    const pageIsDark = dsLuminance(pageBackground) < 0.25;

    // Action colors: what buttons and links are painted with.
    // Only real colors count; greys are text, not actions.
    const actions = new Map();
    for (const button of buttons) {
        const bg = dsHex(getComputedStyle(button).backgroundColor);
        if (bg && bg !== pageBackground) dsCount(actions, bg, 3);
    }
    for (const link of links) {
        dsCount(actions, dsHex(getComputedStyle(link).color), 1);
    }
    const actionColors = dsTop(actions, 8)
        .map(([hex]) => hex)
        .filter((hex) => dsSaturation(hex) >= 0.35)
        .slice(0, 4);

    // Text: the strongest common text color is the main one,
    // the softer neutrals are muted text.
    const mostUsed = textTop[0]?.[1] || 0;
    const onPage = textTop.filter(
        ([hex, weight]) => weight >= mostUsed * 0.08 && dsContrast(hex, pageBackground) >= 1.6,
    );
    const mainText = [...onPage].sort(
        (a, b) => dsContrast(b[0], pageBackground) - dsContrast(a[0], pageBackground),
    )[0]?.[0];
    const mutedText = onPage
        .map(([hex]) => hex)
        .filter(
            (hex) => hex !== mainText && dsSaturation(hex) < 0.35 && !actionColors.includes(hex),
        );

    const palette = new Map();
    const add = (hex, role, usage) => {
        if (!hex) return;
        const existing = palette.get(hex);
        if (existing) {
            if (!existing.roles.includes(role)) existing.roles.push(role);
        } else {
            palette.set(hex, { hex, roles: [role], usage });
        }
    };

    add(pageBackground, "page background", "body background");
    if (mainText) add(mainText, "text", "headings and body text");
    mutedText.slice(0, 2).forEach((hex) => add(hex, "muted text", "secondary text, captions"));
    actionColors
        .slice(0, 2)
        .forEach((hex, index) =>
            add(
                hex,
                index === 0 ? "primary action" : "secondary action",
                "buttons, links, highlights",
            ),
        );

    bgTop
        .map(([hex]) => hex)
        .filter((hex) => hex !== pageBackground && !actionColors.includes(hex))
        .slice(0, 3)
        .forEach((hex) => {
            const inverse = dsLuminance(hex) < 0.25 !== pageIsDark;
            add(
                hex,
                inverse ? "inverse surface" : "surface",
                inverse ? "contrasting sections (footer, banners)" : "sections, cards, panels",
            );
        });

    dsTop(borderColors, 2).forEach(([hex]) => add(hex, "border", "dividers and outlines"));

    return {
        pageBackground,
        text: textTop.map(([hex, weight]) => ({ hex, weight })),
        backgrounds: bgTop.map(([hex, weight]) => ({ hex, weight })),
        borders: dsTop(borderColors, 4).map(([hex, count]) => ({ hex, count })),
        actions: actionColors,
        icons: dsTop(iconColors, 4).map(([hex]) => hex),
        palette: [...palette.values()],
    };
}

function headingStyle(selector) {
    const element = [...document.querySelectorAll(selector)].find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && !isDevStyleUI(el);
    });

    if (!element) return null;

    const style = getComputedStyle(element);

    return {
        family: dsFirstFamily(style.fontFamily),
        size: `${dsPx(style.fontSize)}px`,
        weight: style.fontWeight,
        lineHeight:
            style.lineHeight === "normal"
                ? "normal"
                : `${(parseFloat(style.lineHeight) / parseFloat(style.fontSize)).toFixed(2)}`,
        letterSpacing: style.letterSpacing,
        transform: style.textTransform,
        color: dsHex(style.color),
        sample: element.textContent.trim().replace(/\s+/g, " ").slice(0, 60),
    };
}

function analyzeTypography({ families, sizes, weights }) {
    const roles = {};

    for (const [role, selector] of [
        ["Display / H1", "h1"],
        ["H2", "h2"],
        ["H3", "h3"],
        ["H4", "h4"],
        ["Body", "p, li"],
        ["Small", "small, figcaption, .caption, .text-sm"],
        ["Button", "button, .btn, [role=button]"],
        ["Link", "a"],
        ["Code", "code, pre"],
    ]) {
        const style = headingStyle(selector);
        if (style) roles[role] = style;
    }

    return {
        families: dsTop(families, 4).map(([name, count]) => ({ name, count })),
        scale: dsTop(sizes, 12)
            .map(([size, count]) => ({ size, count }))
            .sort((a, b) => b.size - a.size),
        weights: dsTop(weights, 6)
            .map(([weight, count]) => ({ weight, count }))
            .sort((a, b) => a.weight - b.weight),
        roles,
    };
}

function analyzeSpacing(spacing) {
    const common = dsTop(spacing, 14)
        .map(([value]) => value)
        .sort((a, b) => a - b);
    const base =
        [8, 4, 6, 5].find((unit) => {
            const fits = common.filter((value) => value % unit === 0).length;
            return fits >= common.length * 0.7;
        }) || 4;

    return { base, scale: common };
}

function analyzeLayout({ containers, grids, viewport }) {
    const container = dsTop(containers, 3).map(([width, count]) => ({ width, count }));

    // Page outline: the body's main blocks, one or two levels deep.
    const outline = [];
    const describe = (element, depth) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();

        if (!dsIsVisible(element, style, rect) || rect.height < 24 || isDevStyleUI(element)) return;

        const tag = element.tagName.toLowerCase();
        const role = element.getAttribute("role");
        const heading = element.querySelector("h1, h2, h3");
        const isSection = ["section", "article"].includes(tag) || role === "region";
        const nearTop = rect.top + window.scrollY < window.innerHeight * 1.2;
        let name = "Block";

        if (tag === "header" || role === "banner") name = "Header";
        else if (tag === "nav" || role === "navigation") name = "Navigation";
        else if (tag === "footer" || role === "contentinfo") name = "Footer";
        else if (tag === "aside") name = "Sidebar";
        else if (/^h[1-6]$/.test(tag)) name = "Heading";
        else if (tag === "main" || role === "main") name = "Main";
        else if (element.querySelector("h1") && nearTop && depth > 0) name = "Hero";
        else if (isSection && heading)
            name = `Section: "${heading.textContent.trim().replace(/\s+/g, " ").slice(0, 40)}"`;
        else if (isSection) name = "Section";
        else if (element.children.length > 1 && style.display.includes("grid")) name = "Grid";

        let layout = "stacked";
        if (style.display.includes("grid")) {
            const columns = style.gridTemplateColumns.split(" ").filter(Boolean).length;
            layout = `grid · ${columns} column${columns === 1 ? "" : "s"}${style.columnGap !== "normal" ? ` · gap ${style.columnGap}` : ""}`;
        } else if (style.display.includes("flex")) {
            const children = [...element.children].filter(
                (child) => child.getBoundingClientRect().width > 0,
            ).length;
            layout = `flex ${style.flexDirection.startsWith("row") ? "row" : "column"} · ${children} item${children === 1 ? "" : "s"}${style.justifyContent !== "normal" ? ` · ${style.justifyContent}` : ""}`;
        }

        outline.push({
            depth,
            name,
            tag: `${tag}${element.id ? `#${element.id}` : ""}`,
            height: Math.round(rect.height),
            width: Math.round(rect.width),
            layout,
            background: dsHex(style.backgroundColor),
            padding: dsBox(
                style.paddingTop,
                style.paddingRight,
                style.paddingBottom,
                style.paddingLeft,
            ),
        });

        // Look inside wrappers that are a single child or the main area.
        if (depth < 2) {
            const children = [...element.children].filter((child) => {
                const box = child.getBoundingClientRect();
                return box.height >= 40 && box.width >= viewport * 0.5;
            });

            if (children.length >= 1 && (children.length > 1 || depth === 0)) {
                children.slice(0, 14).forEach((child) => describe(child, depth + 1));
            }
        }
    };

    let roots = [...document.body.children].filter((child) => !isDevStyleUI(child));

    // Apps often wrap everything in one div: start inside it.
    while (roots.length === 1 && roots[0].children.length) {
        roots = [...roots[0].children];
    }

    roots.slice(0, 20).forEach((child) => describe(child, 0));

    const gridSummary = new Map();
    for (const grid of grids) {
        dsCount(
            gridSummary,
            `${grid.kind === "grid" ? "CSS grid" : "Flex row"} · ${grid.columns} columns${grid.gap && grid.gap !== "normal" ? ` · gap ${grid.gap}` : ""}`,
            1,
        );
    }

    return {
        viewport,
        container,
        outline,
        grids: dsTop(gridSummary, 8).map(([pattern, count]) => ({ pattern, count })),
    };
}

function collectBreakpoints() {
    const found = new Map();

    for (const sheet of document.styleSheets) {
        let rules;
        try {
            rules = sheet.cssRules;
        } catch {
            continue;
        }

        const walk = (list) => {
            for (const rule of list) {
                if (rule.media) {
                    for (const match of rule.media.mediaText.matchAll(
                        /(min|max)-width:\s*([\d.]+)(px|em|rem)/g,
                    )) {
                        const px = match[3] === "px" ? Number(match[2]) : Number(match[2]) * 16;
                        dsCount(found, `${match[1]}-width: ${Math.round(px)}px`, 1);
                    }
                }
                if (rule.cssRules) walk(rule.cssRules);
            }
        };

        walk(rules);
    }

    return dsTop(found, 8)
        .map(([query, count]) => ({ query, count }))
        .sort((a, b) => parseInt(a.query.split(": ")[1]) - parseInt(b.query.split(": ")[1]));
}

function collectCSSVariables() {
    const variables = new Map();

    for (const sheet of document.styleSheets) {
        let rules;
        try {
            rules = sheet.cssRules;
        } catch {
            continue;
        }

        for (const rule of rules) {
            if (rule.selectorText && /(^|,)\s*(:root|html)\s*($|,)/.test(rule.selectorText)) {
                for (const prop of rule.style) {
                    if (prop.startsWith("--") && variables.size < 80) {
                        variables.set(prop, rule.style.getPropertyValue(prop).trim());
                    }
                }
            }
        }
    }

    return [...variables].map(([name, value]) => ({ name, value }));
}

// "12px 20px 12px 20px" -> "12px 20px"
function dsBox(top, right, bottom, left) {
    if (top === bottom && right === left) return top === right ? top : `${top} ${right}`;
    if (right === left) return `${top} ${right} ${bottom}`;
    return `${top} ${right} ${bottom} ${left}`;
}

// :hover rules from the page's stylesheets (the ones we can read).
let hoverRules = null;

const HOVER_PROPS = [
    "color",
    "background-color",
    "background",
    "border-color",
    "box-shadow",
    "transform",
    "opacity",
    "text-decoration",
    "text-decoration-line",
    "filter",
];

function getHoverRules() {
    if (hoverRules) return hoverRules;

    hoverRules = [];

    const walk = (rules) => {
        for (const rule of rules) {
            if (rule.selectorText?.includes(":hover")) {
                const parts = rule.selectorText
                    .split(",")
                    .filter((part) => part.includes(":hover"))
                    .map((part) => part.replace(/:hover/g, "").trim() || "*");
                hoverRules.push({ parts, style: rule.style });
            } else if (
                rule.cssRules &&
                !(rule.media && !window.matchMedia(rule.media.mediaText).matches)
            ) {
                walk(rule.cssRules);
            }
        }
    };

    for (const sheet of document.styleSheets) {
        try {
            walk(sheet.cssRules);
        } catch {
            // Stylesheets from other sites can't be read.
        }
    }

    return hoverRules;
}

function hoverCSS(element) {
    const css = {};

    for (const { parts, style } of getHoverRules()) {
        const matches = parts.some((selector) => {
            try {
                return element.matches(selector);
            } catch {
                return false;
            }
        });

        if (!matches) continue;

        for (const prop of HOVER_PROPS) {
            const value = style.getPropertyValue(prop);
            if (value) css[prop] = dsHex(value) || value.trim();
        }
    }

    return css;
}

const COMPONENT_PROPS = [
    "color",
    "background-color",
    "background-image",
    "font-family",
    "font-size",
    "font-weight",
    "line-height",
    "letter-spacing",
    "text-transform",
    "padding",
    "border",
    "border-radius",
    "box-shadow",
    "height",
];

function componentCSS(element) {
    const style = getComputedStyle(element);
    const css = {};

    for (const prop of COMPONENT_PROPS) {
        let value = style.getPropertyValue(prop);

        if (prop === "padding")
            value = dsBox(
                style.paddingTop,
                style.paddingRight,
                style.paddingBottom,
                style.paddingLeft,
            );
        if (prop === "border")
            value =
                dsPx(style.borderTopWidth) && style.borderTopStyle !== "none"
                    ? `${style.borderTopWidth} ${style.borderTopStyle} ${dsHex(style.borderTopColor) || style.borderTopColor}`
                    : "none";
        if (prop === "font-family") value = dsFirstFamily(value);
        if (prop.endsWith("color")) value = dsHex(value) || "transparent";
        if (prop === "background-image" && value === "none") continue;
        if (prop === "box-shadow" && value === "none") continue;
        if (prop === "height" && !["BUTTON", "INPUT", "SELECT", "A"].includes(element.tagName))
            continue;
        if (prop === "letter-spacing" && value === "normal") continue;
        if (prop === "text-transform" && value === "none") continue;

        css[prop] = value;
    }

    return css;
}

// Groups look-alike elements and keeps the most used variants.
function componentVariants(list, limit) {
    const groups = new Map();

    for (const element of list) {
        const css = componentCSS(element);
        const key = JSON.stringify([
            css["background-color"],
            css.color,
            css["border-radius"],
            css.border,
            css["font-size"],
        ]);
        const group = groups.get(key);

        if (group) group.count++;
        else
            groups.set(key, {
                css,
                count: 1,
                element,
                label:
                    (element.innerText || element.textContent || "")
                        .trim()
                        .replace(/\s+/g, " ")
                        .slice(0, 28) ||
                    element.getAttribute("placeholder") ||
                    "",
            });
    }

    return [...groups.values()]
        .sort((a, b) => b.count - a.count)
        .slice(0, limit)
        .map(({ css, count, element, label }) => ({
            css,
            count,
            label,
            selector: dsSelectorFor(element),
            hover: hoverCSS(element),
        }));
}

// ---------- outputs ----------

function dsSlug(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function buildDesignTokens(system) {
    const tokens = {
        color: {},
        font: { family: {}, size: {}, weight: {} },
        space: {},
        radius: {},
        shadow: {},
    };

    system.colors.palette.forEach(({ hex, roles }) => {
        tokens.color[dsSlug(roles[0])] ||= { $value: hex, $type: "color" };
    });
    system.colors.actions.forEach(
        (hex, i) => (tokens.color[`action-${i + 1}`] ||= { $value: hex, $type: "color" }),
    );

    system.typography.families.forEach(({ name }, i) => {
        tokens.font.family[i === 0 ? "base" : i === 1 ? "alt" : `family-${i + 1}`] = {
            $value: name,
            $type: "fontFamily",
        };
    });
    Object.entries(system.typography.roles).forEach(([role, style]) => {
        tokens.font.size[dsSlug(role)] = { $value: style.size, $type: "dimension" };
    });
    system.typography.weights.forEach(
        ({ weight }) =>
            (tokens.font.weight[weight] = { $value: Number(weight), $type: "fontWeight" }),
    );
    system.spacing.scale.forEach(
        (value, i) => (tokens.space[i + 1] = { $value: `${value}px`, $type: "dimension" }),
    );
    system.radius.forEach(
        ({ value }, i) =>
            (tokens.radius[value === "9999px" ? "full" : `r${i + 1}`] = {
                $value: value,
                $type: "dimension",
            }),
    );
    system.shadows.forEach(
        ({ value }, i) => (tokens.shadow[`s${i + 1}`] = { $value: value, $type: "shadow" }),
    );

    return tokens;
}

function buildCSSVariables(tokens) {
    const lines = [];

    const walk = (object, path) => {
        for (const [key, value] of Object.entries(object)) {
            if (value && typeof value === "object" && "$value" in value) {
                lines.push(
                    `    --${[...path, key].join("-")}: ${typeof value.$value === "string" && value.$type === "fontFamily" ? `"${value.$value}"` : value.$value};`,
                );
            } else if (value && typeof value === "object") {
                walk(value, [...path, key]);
            }
        }
    };

    walk(tokens, []);

    return `/* Design tokens from ${location.hostname} (DevStyle) */\n:root {\n${lines.join("\n")}\n}\n`;
}

function buildTailwindConfig(tokens) {
    const pick = (group, fn = (v) => v.$value) =>
        Object.fromEntries(Object.entries(group).map(([k, v]) => [k, fn(v)]));

    const config = {
        theme: {
            extend: {
                colors: pick(tokens.color),
                fontFamily: pick(tokens.font.family, (v) => [v.$value, "sans-serif"]),
                fontSize: pick(tokens.font.size),
                spacing: pick(tokens.space),
                borderRadius: pick(tokens.radius),
                boxShadow: pick(tokens.shadow),
            },
        },
    };

    return `// Tailwind theme from ${location.hostname} (DevStyle)\n/** @type {import('tailwindcss').Config} */\nmodule.exports = ${JSON.stringify(config, null, 4)};\n`;
}

function mdTable(headers, rows) {
    if (!rows.length) return "_None found._\n";
    return `| ${headers.join(" | ")} |\n| ${headers.map(() => "---").join(" | ")} |\n${rows.map((row) => `| ${row.join(" | ")} |`).join("\n")}\n`;
}

function cssBlock(css) {
    return Object.entries(css)
        .map(([prop, value]) => `  ${prop}: ${value};`)
        .join("\n");
}

function buildDesignMarkdown(system) {
    const {
        meta,
        colors,
        typography,
        spacing,
        radius,
        shadows,
        borders,
        icons,
        layout,
        breakpoints,
        components,
        variables,
    } = system;
    const family = typography.families[0]?.name || "system sans-serif";
    const primary = colors.actions[0];
    const roundness = radius.length
        ? parseFloat(radius[Math.floor(radius.length / 2)].value) >= 12
            ? "rounded"
            : parseFloat(radius[0].value) <= 4
              ? "sharp to slightly rounded"
              : "softly rounded"
        : "square";

    const out = [];

    out.push(`# Design system: ${meta.title || meta.host}`);
    out.push("");
    out.push(
        `> Extracted from ${meta.url} on ${meta.capturedAt} with DevStyle, at a ${meta.viewport} viewport.`,
    );
    out.push(`> Use this file as the spec when building pages "in the style of ${meta.host}".`);
    out.push("");
    out.push("## Summary");
    out.push("");
    out.push(
        `A ${meta.theme} theme built on **${family}**${typography.families[1] ? ` with **${typography.families[1].name}**` : ""}, ` +
            `${primary ? `with **${primary}** as the main action color` : "with a mostly neutral palette"}, ` +
            `${roundness} corners (${radius.map((r) => r.value).join(", ") || "0"}), a ${spacing.base}px spacing rhythm` +
            `${layout.container[0] ? ` and content in a ${layout.container[0].width} centered container` : ""}.`,
    );
    if (meta.description) out.push("", `Site description: ${meta.description}`);
    out.push("");

    out.push("## Colors", "");
    out.push(
        mdTable(
            ["Role", "Color", "Used for"],
            colors.palette.map((c) => [c.roles.join(", "), `\`${c.hex}\``, c.usage]),
        ),
    );
    out.push("### Action colors", "");
    out.push(
        colors.actions.length
            ? `Buttons and links use: ${colors.actions.map((hex) => `\`${hex}\``).join(", ")}. The first is the primary call to action.\n`
            : "_No colored buttons or links were found; actions are neutral._\n",
    );
    const hovers = components.buttons
        .filter((b) => b.hover["background-color"] || b.hover.background || b.hover.color)
        .map(
            (b) =>
                `"${b.label || "button"}": ${b.css["background-color"]} → ${b.hover["background-color"] || b.hover.background || b.hover.color} on hover`,
        );
    if (hovers.length) out.push(`Hover: ${hovers.join("; ")}.`, "");
    out.push("### All text colors", "");
    out.push(colors.text.map((c) => `\`${c.hex}\``).join(" · ") + "\n");
    out.push("### Background colors (by area)", "");
    out.push(colors.backgrounds.map((c) => `\`${c.hex}\``).join(" · ") + "\n");

    out.push("## Typography", "");
    out.push(
        `Font families: ${typography.families.map((f) => `**${f.name}**`).join(", ") || "system fonts"}.`,
        "",
    );
    out.push(
        mdTable(
            ["Role", "Font", "Size", "Weight", "Line height", "Letter spacing", "Example"],
            Object.entries(typography.roles).map(([role, s]) => [
                role,
                s.family,
                s.size,
                s.weight,
                s.lineHeight,
                s.letterSpacing,
                s.sample ? `"${s.sample.replace(/\|/g, "\\|")}"` : "",
            ]),
        ),
    );
    out.push(`Size scale in use (px): ${typography.scale.map((s) => s.size).join(", ")}.`);
    out.push(`Weights in use: ${typography.weights.map((w) => w.weight).join(", ")}.`, "");

    out.push("## Spacing", "");
    out.push(
        `Base unit: **${spacing.base}px**. Common values (px): ${spacing.scale.join(", ")}.`,
        "",
    );

    out.push("## Shape and depth", "");
    out.push(
        `- Corner radius: ${radius.map((r) => `\`${r.value}\``).join(", ") || "none (square)"}`,
    );
    out.push(`- Border widths: ${borders.map((b) => `\`${b.value}\``).join(", ") || "none"}`);
    out.push(`- Border colors: ${colors.borders.map((b) => `\`${b.hex}\``).join(", ") || "none"}`);
    out.push(`- Shadows: ${shadows.length ? "" : "none (flat)"}`);
    shadows.forEach((s) => out.push(`  - \`${s.value}\``));
    out.push("");

    out.push("## Icons", "");
    if (icons.count) {
        out.push(`- ${icons.count} inline SVG icons, mostly **${icons.style}**.`);
        out.push(`- Sizes: ${icons.sizes.map((s) => s.value).join(", ")} px.`);
        out.push(`- Colors: ${icons.colors.map((c) => `\`${c.value}\``).join(", ")}.`);
        if (icons.libraries.length) out.push(`- Looks like: ${icons.libraries.join(", ")}.`);
    } else {
        out.push("No inline SVG icons found (the page may use images or an icon font).");
    }
    out.push("");

    out.push("## Layout and page skeleton", "");
    out.push(`- Page width measured: ${layout.viewport}px.`);
    out.push(
        `- Content container: ${layout.container.map((c) => `\`${c.width}\``).join(", ") || "full width"}, centered.`,
    );
    if (breakpoints.length)
        out.push(`- Breakpoints: ${breakpoints.map((b) => `\`${b.query}\``).join(", ")}.`);
    if (layout.grids.length) {
        out.push("- Grid patterns:");
        layout.grids.forEach((g) => out.push(`  - ${g.pattern} (×${g.count})`));
    }
    out.push("", "### Page structure, top to bottom", "");
    out.push("```text");
    layout.outline.forEach((block) => {
        out.push(
            `${"  ".repeat(block.depth)}- ${block.name} <${block.tag}> · ${block.width}×${block.height} · ${block.layout}${block.background ? ` · bg ${block.background}` : ""}`,
        );
    });
    out.push("```", "");

    out.push("## Components", "");
    for (const [name, variants] of [
        ["Buttons", components.buttons],
        ["Inputs", components.inputs],
        ["Cards", components.cards],
        ["Links", components.links],
    ]) {
        out.push(`### ${name}`, "");
        if (!variants.length) {
            out.push("_None found._", "");
            continue;
        }
        variants.forEach((variant, i) => {
            out.push(
                `${name.slice(0, -1)} ${i + 1}${variant.label ? ` ("${variant.label}")` : ""}, used ${variant.count}×:`,
            );
            out.push("```css");
            out.push(`.${dsSlug(name.slice(0, -1))}-${i + 1} {`);
            out.push(cssBlock(variant.css));
            out.push("}");
            if (Object.keys(variant.hover).length) {
                out.push(`.${dsSlug(name.slice(0, -1))}-${i + 1}:hover {`);
                out.push(cssBlock(variant.hover));
                out.push("}");
            }
            out.push("```", "");
        });
    }

    if (variables.length) {
        out.push("## CSS variables defined by the site", "");
        out.push("```css", ":root {");
        variables.forEach((v) => out.push(`  ${v.name}: ${v.value};`));
        out.push("}", "```", "");
    }

    out.push("## Instructions for an AI", "");
    out.push(
        [
            `Build new pages that look like they belong to ${meta.host}:`,
            `- Use ${family} for text, with the type roles and sizes above.`,
            `- Use only the colors listed above; ${primary ? `${primary} for primary buttons and key links` : "keep actions neutral"}.`,
            `- Space everything in multiples of ${spacing.base}px, using the common values above.`,
            `- Use the corner radius, borders and shadows listed under Shape and depth.`,
            `- Follow the page structure and grid patterns above for layout${layout.container[0] ? `, inside a ${layout.container[0].width} centered container` : ""}.`,
            `- Recreate buttons, inputs and cards from the component CSS above.`,
            icons.count
                ? `- Use ${icons.style} icons at ${icons.sizes[0]?.value || "24×24"} px${icons.libraries[0] ? ` (${icons.libraries[0]})` : ""}.`
                : "",
        ]
            .filter(Boolean)
            .join("\n"),
    );
    out.push("");

    return out.join("\n");
}

// ---------- export tab actions ----------

let lastDesignSystem = null;

function getDesignSystem() {
    lastDesignSystem = collectDesignSystem();
    return lastDesignSystem;
}

async function copyDesignMarkdown() {
    const markdown = buildDesignMarkdown(getDesignSystem());

    if (await copyText(markdown, "DESIGN.md copied · paste it into any AI")) {
        setExportNote(`DESIGN.md copied · ${markdown.split("\n").length} lines`);
    }
}

function downloadDesignSystem() {
    const system = getDesignSystem();
    const tokens = buildDesignTokens(system);
    const encoder = new TextEncoder();
    const host = system.meta.host || "page";

    const files = [
        { name: "DESIGN.md", bytes: encoder.encode(buildDesignMarkdown(system)) },
        { name: "tokens.json", bytes: encoder.encode(JSON.stringify(tokens, null, 4)) },
        { name: "variables.css", bytes: encoder.encode(buildCSSVariables(tokens)) },
        { name: "tailwind.config.js", bytes: encoder.encode(buildTailwindConfig(tokens)) },
        { name: "design-system.json", bytes: encoder.encode(JSON.stringify(system, null, 4)) },
    ];

    saveBlob(new Blob([makeZip(files)], { type: "application/zip" }), `${host}-design-system.zip`);
    setExportNote(
        `Saved ${host}-design-system.zip · DESIGN.md, tokens, CSS variables, Tailwind config`,
    );
}

// ---------- preview ----------

function openDesignPreview() {
    closeDesignPreview();

    const system = getDesignSystem();
    const { colors, typography, spacing, radius, shadows, icons, layout, components, meta } =
        system;

    const swatch = (hex, label) => `
        <div class="ds-swatch"><span style="background:${hex}"></span><b>${escapeHTML(hex)}</b><small>${escapeHTML(label)}</small></div>`;

    const dialog = document.createElement("div");
    dialog.id = "devstyle-design";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-label", "Design system");

    dialog.innerHTML = `
        <div class="devstyle-design-window">
            <header class="devstyle-assets-header">
                <div><strong>Design system</strong><span>${escapeHTML(meta.host)} · ${meta.theme} theme</span></div>
                <div class="devstyle-design-actions">
                    <button type="button" class="devstyle-copy-secondary" id="devstyle-design-copy" title="Copy DESIGN.md to paste into any AI">Copy for AI</button>
                    <button type="button" class="devstyle-mini-primary" id="devstyle-design-zip">${icon("download", 14)}<span>Download</span></button>
                    <button type="button" class="devstyle-header-button" id="devstyle-design-close" title="Close (Esc)" aria-label="Close">${icon("close")}</button>
                </div>
            </header>
            <div class="devstyle-design-body">
                <section><h4>Colors</h4>
                    <div class="ds-swatches">${colors.palette.map((c) => swatch(c.hex, c.roles.join(", "))).join("")}</div>
                    ${colors.actions.length ? `<h5>Action colors</h5><div class="ds-swatches">${colors.actions.map((hex, i) => swatch(hex, i === 0 ? "primary" : "action")).join("")}</div>` : ""}
                </section>
                <section><h4>Typography</h4>
                    <div class="ds-type">${Object.entries(typography.roles)
                        .slice(0, 7)
                        .map(
                            ([
                                role,
                                s,
                            ]) => `<div class="ds-type-row"><small>${escapeHTML(role)} · ${s.size} / ${s.weight}</small>
                            <span style="font-family:'${escapeAttribute(s.family)}';font-size:${Math.min(parseFloat(s.size), 40)}px;font-weight:${s.weight};color:${s.color || "inherit"};${role === "Button" && components.buttons[0] ? `background:${components.buttons[0].css["background-color"]};padding:4px 10px;border-radius:6px;justify-self:start` : ""}">${escapeHTML(s.sample || "The quick brown fox")}</span></div>`,
                        )
                        .join("")}</div>
                    <p class="ds-note">${typography.families.map((f) => escapeHTML(f.name)).join(" · ")}</p>
                </section>
                <section><h4>Spacing · base ${spacing.base}px</h4>
                    <div class="ds-spacing">${spacing.scale.map((v) => `<div><span style="width:${Math.min(v, 120)}px"></span><small>${v}</small></div>`).join("")}</div>
                </section>
                <section><h4>Radius and shadows</h4>
                    <div class="ds-shapes">
                        ${radius.map((r) => `<div class="ds-shape" style="border-radius:${r.value === "9999px" ? "999px" : r.value}"><small>${r.value === "9999px" ? "full" : r.value}</small></div>`).join("")}
                        ${shadows
                            .slice(0, 3)
                            .map(
                                (s, i) =>
                                    `<div class="ds-shape is-shadow" style="box-shadow:${escapeAttribute(s.value)}"><small>shadow ${i + 1}</small></div>`,
                            )
                            .join("")}
                    </div>
                </section>
                <section><h4>Components</h4>
                    <div class="ds-components">${
                        [...components.buttons, ...components.inputs.slice(0, 1)]
                            .map((v) => {
                                const style = Object.entries(v.css)
                                    .filter(([p]) => p !== "height" && p !== "font-family")
                                    .map(([p, val]) => `${p}:${val}`)
                                    .join(";");
                                return `<div class="ds-component"><span style="${escapeAttribute(style)};display:inline-flex;align-items:center;font-family:'${escapeAttribute(v.css["font-family"] || "inherit")}'">${escapeHTML(v.label || "Button")}</span><small>${v.count}×</small></div>`;
                            })
                            .join("") || "<p class='ds-note'>No buttons or inputs found.</p>"
                    }</div>
                </section>
                <section><h4>Icons</h4>
                    <p class="ds-note">${icons.count ? `${icons.count} icons · ${escapeHTML(icons.style)} · ${icons.sizes.map((s) => s.value).join(", ")} px${icons.libraries.length ? ` · ${escapeHTML(icons.libraries.join(", "))}` : ""}` : "No inline SVG icons."}</p>
                    ${icons.colors.length ? `<div class="ds-swatches">${icons.colors.map((c) => swatch(c.value, `${c.count} icons`)).join("")}</div>` : ""}
                </section>
                <section class="is-wide"><h4>Page skeleton</h4>
                    <p class="ds-note">Container ${escapeHTML(layout.container.map((c) => c.width).join(", ") || "full width")} · ${layout.grids
                        .slice(0, 3)
                        .map((g) => escapeHTML(g.pattern))
                        .join(" · ")}</p>
                    <div class="ds-outline">${layout.outline
                        .map(
                            (b) => `<div class="ds-block" style="margin-left:${b.depth * 16}px">
                            <b>${escapeHTML(b.name)}</b><code>&lt;${escapeHTML(b.tag)}&gt;</code><span>${escapeHTML(b.layout)}</span><small>${b.width}×${b.height}</small></div>`,
                        )
                        .join("")}</div>
                </section>
            </div>
        </div>
    `;

    mountUI(dialog);

    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) closeDesignPreview();
    });
    dialog.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeDesignPreview();
    });
    dialog.addEventListener("wheel", (event) => event.stopPropagation(), { passive: true });

    uiById("devstyle-design-close").addEventListener("click", closeDesignPreview);
    uiById("devstyle-design-copy").addEventListener("click", copyDesignMarkdown);
    uiById("devstyle-design-zip").addEventListener("click", downloadDesignSystem);
    uiById("devstyle-design-close").focus();
}

function closeDesignPreview() {
    uiById("devstyle-design")?.remove();
}
