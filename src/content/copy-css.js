// =====================================================
// COPY CSS
//
// Copies only what DevStyle changed (not styles the page
// already had inline), wrapped in a selector that matches
// just that element.
// =====================================================

// "css" | "tailwind" | "bootstrap" | "react". Remembered across pages.
let exportFormat = "css";

const EXPORT_FORMATS = {
    css: { label: "CSS", button: "Copy CSS" },
    tailwind: { label: "Tailwind", button: "Copy Tailwind" },
    bootstrap: { label: "Bootstrap", button: "Copy Bootstrap" },
    react: { label: "React", button: "Copy React style" },
};

async function loadExportFormat() {
    try {
        const stored = await chrome.storage.local.get("devstyle:exportFormat");
        const format = stored["devstyle:exportFormat"];

        if (EXPORT_FORMATS[format]) {
            exportFormat = format;
        }
    } catch {
        // Storage unavailable: keep the default.
    }
}

function setExportFormat(format) {
    if (!EXPORT_FORMATS[format]) {
        return;
    }

    exportFormat = format;

    chrome.storage.local.set({ "devstyle:exportFormat": format }).catch(() => {});

    updateExportFormatUI();
}

function updateExportFormatUI() {
    panel?.querySelectorAll("[data-export-format]").forEach((button) => {
        const active = button.dataset.exportFormat === exportFormat;

        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
    });

    const copyButton = uiById("devstyle-copy");

    if (copyButton) {
        copyButton.textContent = EXPORT_FORMATS[exportFormat].button;
    }
}

function setupExportFormat() {
    panel.querySelectorAll("[data-export-format]:not([data-code-tab])").forEach((button) => {
        button.addEventListener("click", () => {
            if (button.dataset.exportFormat === exportFormat) return;
            setExportFormat(button.dataset.exportFormat);
            // The Code tab shows a different view per format.
            if (panelTab === "code") refreshEditor();
        });
    });

    updateExportFormatUI();
}

async function copyChangedCSS(element) {
    const output = buildExport(element, exportFormat, false);

    if (!output) {
        setStatus("No changes to copy yet");
        return;
    }

    if (
        await copyText(
            withFontImports(output, [element]),
            `${EXPORT_FORMATS[exportFormat].label} copied!${fontHint([element])}`,
        )
    ) {
        flashCopied(uiById("devstyle-copy"));
    }
}

// CSS exports start with the @import for any Google Fonts used.
// Tailwind and React output can't hold one, so the status line
// points to the font's own Copy buttons instead.
function withFontImports(output, elements) {
    if (exportFormat !== "css") {
        return output;
    }

    const fonts = getGoogleFontsInChanges(elements);

    if (!fonts.length) {
        return output;
    }

    return `@import url("${googleFontUrl(fonts)}");\n\n${output}`;
}

function fontHint(elements) {
    if (exportFormat === "css" || !getGoogleFontsInChanges(elements).length) {
        return "";
    }

    return " Copy the font link from Typography.";
}

async function copyAllChangedCSS() {
    const blocks = getChangedElements()
        .map((element) => buildExport(element, exportFormat, true))
        .filter(Boolean);

    // Free CSS from the Code section is plain CSS in any format.
    if (hasPageCSS()) {
        blocks.push(`/* Page CSS */\n${pageCSS.trim()}`);
    }

    if (!blocks.length) {
        setStatus("No changes to copy yet");
        return;
    }

    const label = EXPORT_FORMATS[exportFormat].label;

    const elements = getChangedElements();

    const copied = await copyText(
        withFontImports(blocks.join("\n\n"), elements),
        `Copied ${blocks.length} ${label} ${blocks.length === 1 ? "rule" : "rules"}!${fontHint(elements)}`,
    );

    if (copied) {
        flashCopied(uiById("devstyle-copy-all"));
    }
}

// withContext: include the selector (used by "Copy all", where
// several elements are exported together).
function buildExport(element, format, withContext) {
    if (format === "tailwind") {
        return buildTailwindExport(element, withContext);
    }

    if (format === "react") {
        return buildReactExport(element, withContext);
    }

    if (format === "bootstrap") {
        return buildBootstrapExport(element, withContext);
    }

    return buildCSSRule(element);
}

// Browsers store colors as rgb(); exports read better as hex.
// Only exact solid rgb() colors are converted.
function prettyValue(value) {
    return String(value).replace(
        /rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*1(?:\.0+)?\s*)?\)/g,
        (match) => colorToHex(parseColor(match)),
    );
}

// { hover: [declarations], focus: [...], ... } for an element.
function groupStateChanges(element) {
    const groups = {};

    for (const change of getChangedStateProperties(element)) {
        (groups[change.state] ||= []).push(change);
    }

    return groups;
}

function buildTailwindExport(element, withContext) {
    // p-6, not pt-6 pr-6 pb-6 pl-6.
    const changed = collapseLonghands(getChangedProperties(element), { joinUnequal: false });
    const classes = [toTailwindClasses(changed)];

    // State edits become variants: hover:bg-blue-700
    for (const [state, declarations] of Object.entries(groupStateChanges(element))) {
        const stateClasses = toTailwindClasses(declarations)
            .split(" ")
            .filter(Boolean)
            .map((className) => `${state}:${className}`);

        classes.push(stateClasses.join(" "));
    }

    const output = classes.filter(Boolean).join(" ");

    if (!output) {
        return "";
    }

    if (!withContext) {
        return output;
    }

    return `/* ${getUniqueSelector(element)} */\n${output}`;
}

const REACT_UNITLESS = new Set([
    "opacity",
    "z-index",
    "font-weight",
    "flex-grow",
    "flex-shrink",
    "order",
    "line-height",
]);

function toReactKey(prop) {
    if (prop.startsWith("--")) {
        return JSON.stringify(prop);
    }

    return prop.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
}

function toReactValue(prop, value) {
    if (REACT_UNITLESS.has(prop) && /^-?\d+(\.\d+)?$/.test(value)) {
        return value;
    }

    return JSON.stringify(value);
}

function buildReactExport(element, withContext) {
    const changed = getChangedProperties(element).filter(({ value }) => value);
    const states = groupStateChanges(element);

    if (!changed.length && !Object.keys(states).length) {
        return "";
    }

    const parts = [];

    if (changed.length) {
        const lines = changed.map(({ prop, value, priority }) => {
            const note = priority ? " // was !important (not supported inline)" : "";
            return `    ${toReactKey(prop)}: ${toReactValue(prop, prettyValue(value))},${note}`;
        });

        parts.push(["style={{", ...lines, "}}"].join("\n"));
    }

    // Inline styles can't target states, so point to the CSS.
    for (const [state, declarations] of Object.entries(states)) {
        const css = declarations
            .map(({ prop, value }) => `${prop}: ${prettyValue(value)};`)
            .join(" ");
        parts.push(`// :${state} can't be an inline style. Add to your CSS: ${css}`);
    }

    const body = parts.join("\n");

    return withContext ? `// ${getUniqueSelector(element)}\n${body}` : body;
}

function buildCSSRule(element) {
    const changed = getChangedProperties(element);
    const states = groupStateChanges(element);

    if (!changed.length && !Object.keys(states).length) {
        return "";
    }

    const selector = getUniqueSelector(element);
    const label = getElementLabel(element).replace(/\*\//g, "* /");
    const lines = [`/* DevStyle: ${label} */`];

    if (changed.length) {
        const declarations = [];
        const removed = [];

        for (const { prop, value, priority, original } of changed) {
            if (value) {
                declarations.push(
                    `    ${prop}: ${prettyValue(value)}${priority ? " !important" : ""};`,
                );
            } else {
                removed.push(`    /* removed ${prop} (was ${original}) */`);
            }
        }

        lines.push(`${selector} {`, ...declarations, ...removed, "}");
    }

    for (const [state, declarations] of Object.entries(states)) {
        if (changed.length) lines.push("");

        lines.push(
            `${selector}:${state} {`,
            ...declarations.map(({ prop, value }) => `    ${prop}: ${prettyValue(value)};`),
            "}",
        );
    }

    return lines.join("\n");
}

function getElementLabel(element) {
    let label = `<${element.tagName.toLowerCase()}>`;

    if (element.id) {
        label += ` #${element.id}`;
    }

    const classes = [...element.classList].slice(0, 3);

    if (classes.length) {
        label += ` .${classes.join(".")}`;
    }

    return label;
}

// =====================================================
// UNIQUE SELECTOR
// Prefers #id, otherwise a short tag.class path with
// :nth-of-type only where siblings would also match.
// =====================================================

function getUniqueSelector(element) {
    if (element === document.documentElement) {
        return "html";
    }

    if (element === document.body) {
        return "body";
    }

    const parts = [];
    let node = element;

    while (node && node.nodeType === Node.ELEMENT_NODE && node !== document.documentElement) {
        if (node.id) {
            const idSelector = `#${CSS.escape(node.id)}`;

            if (matchesOnly(idSelector, node)) {
                parts.unshift(idSelector);

                const selector = parts.join(" > ");

                if (matchesOnly(selector, element)) {
                    return selector;
                }

                break;
            }
        }

        if (node === document.body) {
            parts.unshift("body");
            break;
        }

        let part = node.tagName.toLowerCase();

        const classes = [...node.classList].filter(isStableClass).slice(0, 2);

        if (classes.length) {
            part += classes.map((name) => `.${CSS.escape(name)}`).join("");
        }

        const parent = node.parentElement;

        if (parent) {
            const siblingsMatching = [...parent.children].filter((child) =>
                safeMatches(child, part),
            );

            if (siblingsMatching.length > 1) {
                const sameTag = [...parent.children].filter(
                    (child) => child.tagName === node.tagName,
                );

                part += `:nth-of-type(${sameTag.indexOf(node) + 1})`;
            }
        }

        parts.unshift(part);

        const selector = parts.join(" > ");

        if (matchesOnly(selector, element)) {
            return selector;
        }

        node = parent;
    }

    return parts.join(" > ");
}

// Skip classes that look generated (CSS modules, styled-components
// hashes) or state classes that may not be there next time.
function isStableClass(name) {
    if (name.startsWith("devstyle")) return false;
    if (/^(is|has)-/.test(name)) return false;
    if (/^(css|sc|jsx|svelte|emotion)-[a-z0-9]+$/i.test(name)) return false;
    if (/[a-z0-9]{6,}_[a-z0-9]{5,}$/i.test(name)) return false;
    return true;
}

function safeMatches(element, selector) {
    try {
        return element.matches(selector);
    } catch {
        return false;
    }
}

function matchesOnly(selector, element) {
    try {
        const matches = document.querySelectorAll(selector);
        return matches.length === 1 && matches[0] === element;
    } catch {
        return false;
    }
}

// =====================================================
// CLIPBOARD
// navigator.clipboard only exists on https pages, so fall
// back to a hidden textarea on plain http sites.
// =====================================================

async function copyText(text, successMessage) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
        } else {
            copyWithTextarea(text);
        }

        setStatus(successMessage);
        return true;
    } catch (error) {
        try {
            copyWithTextarea(text);
            setStatus(successMessage);
            return true;
        } catch {
            console.error("Failed to copy CSS:", error);
            setStatus("Could not copy. Check clipboard permissions.");
            return false;
        }
    }
}

function copyWithTextarea(text) {
    const textarea = document.createElement("textarea");

    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none;";

    mountUI(textarea);

    textarea.select();

    const ok = document.execCommand("copy");

    textarea.remove();

    if (!ok) {
        throw new Error("execCommand copy failed");
    }
}
