// =====================================================
// COPY CSS
//
// Copies only what DevStyle changed (not styles the page
// already had inline), wrapped in a selector that matches
// just that element.
// =====================================================

async function copyChangedCSS(element) {
    const rule = buildCSSRule(element);

    if (!rule) {
        setStatus("No changes to copy yet");
        return;
    }

    await copyText(rule, "CSS copied!");
}

async function copyAllChangedCSS() {
    const rules = getChangedElements().map(buildCSSRule).filter(Boolean);

    if (!rules.length) {
        setStatus("No changes to copy yet");
        return;
    }

    await copyText(
        rules.join("\n\n"),
        `Copied ${rules.length} rule${rules.length === 1 ? "" : "s"}!`,
    );
}

function buildCSSRule(element) {
    const changed = getChangedProperties(element);

    if (!changed.length) {
        return "";
    }

    const declarations = [];
    const removed = [];

    for (const { prop, value, priority, original } of changed) {
        if (value) {
            declarations.push(`    ${prop}: ${value}${priority ? " !important" : ""};`);
        } else {
            removed.push(`    /* removed ${prop} (was ${original}) */`);
        }
    }

    // getElementName returns escaped HTML; the comment needs plain text.
    const label = getElementLabel(element).replace(/\*\//g, "* /");

    return [
        `/* DevStyle: ${label} */`,
        `${getUniqueSelector(element)} {`,
        ...declarations,
        ...removed,
        "}",
    ].join("\n");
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
    } catch (error) {
        try {
            copyWithTextarea(text);
            setStatus(successMessage);
        } catch {
            console.error("Failed to copy CSS:", error);
            setStatus("Could not copy. Check clipboard permissions.");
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
