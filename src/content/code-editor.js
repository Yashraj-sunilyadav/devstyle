// =====================================================
// CODE EDITOR
//
// A small editor (textarea + highlighted copy behind it) used for
// the HTML section and the Code section.
//
// Code section:
// - Element: the element's styles as CSS declarations. Typing
//   applies them live and they go through the change tracker, so
//   undo, reset, saving and Copy CSS work as usual.
// - Page: free CSS for the whole page (any selectors), like a user
//   stylesheet. Saved with the page and added to "Copy all".
// =====================================================

const CODE_APPLY_DELAY_MS = 350;

let codeScope = "element";

let pageCSS = "";

let pageSheet = null;

// ---------- highlighting ----------

function highlightCSS(code, inBlock = false) {
    let html = "";
    let depth = inBlock ? 1 : 0;
    let i = 0;
    // "name" until a colon, then "value" until ; or }
    let part = "name";

    const wrap = (cls, text) => `<span class="ds-tok-${cls}">${escapeCode(text)}</span>`;

    while (i < code.length) {
        const rest = code.slice(i);
        let m;

        if ((m = rest.match(/^\/\*[\s\S]*?(\*\/|$)/))) {
            html += wrap("comment", m[0]);
        } else if ((m = rest.match(/^("[^"\n]*"?|'[^'\n]*'?)/))) {
            html += wrap("string", m[0]);
        } else if (rest[0] === "{") {
            depth++;
            part = "name";
            html += wrap("punct", "{");
            m = ["{"];
        } else if (rest[0] === "}") {
            depth = Math.max(inBlock ? 1 : 0, depth - 1);
            part = "name";
            html += wrap("punct", "}");
            m = ["}"];
        } else if (depth === 0 && (m = rest.match(/^@[\w-]+/))) {
            html += wrap("at", m[0]);
        } else if (depth === 0 && (m = rest.match(/^[^{/"']+/))) {
            html += wrap("selector", m[0]);
        } else if (part === "name" && (m = rest.match(/^[\w-]+(?=\s*:)/))) {
            // Inside a block a name followed by ":" is a property,
            // unless it's a nested selector like a:hover {.
            html += wrap("prop", m[0]);
        } else if (part === "name" && rest[0] === ":") {
            part = "value";
            html += wrap("punct", ":");
            m = [":"];
        } else if (rest[0] === ";") {
            part = "name";
            html += wrap("punct", ";");
            m = [";"];
        } else if (part === "value" && (m = rest.match(/^!important/i))) {
            html += wrap("important", m[0]);
        } else if (part === "value" && (m = rest.match(/^#[0-9a-f]{3,8}\b/i))) {
            html += wrap("color", m[0]);
        } else if (
            part === "value" &&
            (m = rest.match(/^-?\d*\.?\d+(px|rem|em|%|vh|vw|s|ms|deg|fr|ch)?/))
        ) {
            html += wrap("number", m[0]);
        } else if (part === "value" && (m = rest.match(/^[\w-]+(?=\()/))) {
            html += wrap("fn", m[0]);
        } else {
            m = rest.match(/^[\s\S]/);
            html += escapeCode(m[0]);
        }

        i += m[0].length;
    }

    return html;
}

function escapeCode(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function highlightHTML(code) {
    const wrap = (cls, text) => `<span class="ds-tok-${cls}">${escapeCode(text)}</span>`;

    return code.replace(
        /<!--[\s\S]*?(?:-->|$)|<\/?[\w-]+(?:[^>"']|"[^"]*"?|'[^']*'?)*>?|[^<]+|</g,
        (token) => {
            if (token.startsWith("<!--")) return wrap("comment", token);

            const tag = token.match(/^(<\/?)([\w-]+)([\s\S]*?)(\/?>)?$/);

            if (!tag) return escapeCode(token);

            const [, open, name, attrs, close = ""] = tag;
            const attrHTML = attrs.replace(
                /([^\s=]+)(\s*=\s*)("[^"]*"?|'[^']*'?|[^\s>]+)?|[\s\S]/g,
                (match, attr, eq, value) =>
                    attr
                        ? wrap("attr", attr) +
                          (eq ? escapeCode(eq) : "") +
                          (value ? wrap("string", value) : "")
                        : escapeCode(match),
            );

            return (
                wrap("punct", open) +
                wrap("tag", name) +
                attrHTML +
                (close ? wrap("punct", close) : "")
            );
        },
    );
}

function renderCodeEditor(id, value, lang, placeholder = "") {
    return `
        <div class="devstyle-code" data-lang="${lang}">
            <pre class="devstyle-code-highlight" aria-hidden="true"><code></code></pre>
            <textarea id="${id}" class="devstyle-code-input" spellcheck="false" autocomplete="off"
                autocapitalize="off" wrap="${lang === "html" ? "soft" : "off"}" placeholder="${escapeAttribute(placeholder)}">${escapeHTML(value)}</textarea>
        </div>
    `;
}

function setupCodeEditor(textarea, lang, onChange) {
    const highlight = textarea.parentElement.querySelector("code");

    const paint = () => {
        const value = textarea.value;
        // A trailing newline needs a character after it to show.
        const html =
            lang === "html" ? highlightHTML(value) : highlightCSS(value, lang === "css-inline");
        highlight.innerHTML = `${html}\n `;
        syncScroll();
        autoGrow();
    };

    const syncScroll = () => {
        highlight.parentElement.scrollTop = textarea.scrollTop;
        highlight.parentElement.scrollLeft = textarea.scrollLeft;
    };

    const autoGrow = () => {
        textarea.style.height = "auto";
        const height = Math.min(Math.max(textarea.scrollHeight, 72), 320);
        textarea.style.height = `${height}px`;
        textarea.parentElement.style.height = `${height}px`;
    };

    textarea.addEventListener("input", () => {
        paint();
        onChange?.(textarea.value);
    });
    textarea.addEventListener("scroll", syncScroll);
    textarea.addEventListener("devstyle-refresh", paint);

    textarea.addEventListener("keydown", (event) => {
        if (event.key === "Tab" && !event.shiftKey) {
            event.preventDefault();
            // execCommand keeps the textarea's own undo working.
            document.execCommand("insertText", false, "  ") ||
                textarea.setRangeText("  ", textarea.selectionStart, textarea.selectionEnd, "end");
            textarea.dispatchEvent(new Event("input"));
        }
    });

    // The panel is a fixed size; the editor scrolls inside it
    // instead of the page under it.
    textarea.addEventListener("wheel", (event) => event.stopPropagation(), { passive: true });

    requestAnimationFrame(paint);
}

// ---------- CSS declarations ----------

// "color: red; margin: 0 !important" -> [{ prop, value, priority }]
function parseDeclarations(text) {
    const declarations = [];
    const clean = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/[{}]/g, ";");

    let current = "";
    let quote = null;
    let parens = 0;

    const push = () => {
        const index = current.indexOf(":");

        if (index > 0) {
            const prop = current.slice(0, index).trim().toLowerCase();
            let value = current.slice(index + 1).trim();
            let priority = "";

            if (/!\s*important$/i.test(value)) {
                priority = "important";
                value = value.replace(/!\s*important$/i, "").trim();
            }

            if (/^(--)?[a-z-]+$/.test(prop) && value) {
                declarations.push({
                    prop: prop.startsWith("--") ? current.slice(0, index).trim() : prop,
                    value,
                    priority,
                });
            }
        }

        current = "";
    };

    for (const char of clean) {
        if (quote) {
            if (char === quote) quote = null;
        } else if (char === '"' || char === "'") {
            quote = char;
        } else if (char === "(") {
            parens++;
        } else if (char === ")") {
            parens = Math.max(0, parens - 1);
        } else if (char === ";" && parens === 0) {
            push();
            continue;
        }

        current += char;
    }

    push();

    return declarations;
}

// cssText keeps shorthands (padding: 24px), so this reads the
// way it was written instead of as a list of longhands.
function formatInlineStyle(element) {
    return parseDeclarations(element.style.cssText)
        .map(({ prop, value, priority }) => `${prop}: ${value}${priority ? " !important" : ""};`)
        .join("\n");
}

// What to write so the element's inline style becomes `text`.
// The browser expands shorthands on a scratch element, and the
// two are compared property by property.
function diffInlineStyle(element, text) {
    const scratch = document.createElement("div");

    scratch.style.cssText = text.replace(/\/\*[\s\S]*?\*\//g, "");

    const list = [];

    for (const prop of new Set([...element.style, ...scratch.style])) {
        const now = readInline(element, prop);
        const wanted = {
            value: scratch.style.getPropertyValue(prop),
            priority: scratch.style.getPropertyPriority(prop),
        };

        if (now.value !== wanted.value || now.priority !== wanted.priority) {
            list.push({ element, prop, value: wanted });
        }
    }

    return list;
}

// ---------- page CSS ----------

function setPageCSS(css) {
    pageCSS = css;

    if (!pageSheet) {
        pageSheet = new CSSStyleSheet();
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, pageSheet];
    }

    // @import isn't allowed in constructed stylesheets.
    try {
        pageSheet.replaceSync(css.replace(/@import[^;]*;?/g, ""));
    } catch {
        // Keep the last stylesheet that worked.
    }
}

let pageCSSBefore = null;

function changePageCSS(css) {
    const before = pageCSSBefore ?? pageCSS;

    setPageCSS(css);

    recordHistory(
        [
            {
                element: document.documentElement,
                prop: "page CSS",
                state: null,
                dom: true,
                before: {},
                after: {},
                undo: () => setPageCSS(before),
                redo: () => setPageCSS(css),
            },
        ],
        "page-css",
    );

    // One undo step per pause in typing.
    clearTimeout(changePageCSS.timer);
    pageCSSBefore = before;
    changePageCSS.timer = setTimeout(() => (pageCSSBefore = null), 1200);

    scheduleSave();
    updateChangeUI();
}

function hasPageCSS() {
    return pageCSS.trim() !== "";
}

// ---------- Code tab ----------

// "styles" | "html"
let codeView = "styles";

// What the read-only output shows: "element" | "all"
let codeOutputScope = "element";

function renderCodeTab(element) {
    const sub = (id, label) =>
        `<button type="button" role="tab" data-code-view="${id}" class="${codeView === id ? "is-active" : ""}">${label}</button>`;

    return `
        <div class="devstyle-code-tab">
            <div class="devstyle-code-top">
                <div class="devstyle-segmented devstyle-code-views" role="tablist" aria-label="Code view">
                    ${sub("styles", "Styles")}
                    ${sub("html", "HTML")}
                </div>
            </div>
            ${codeView === "html" ? renderHTMLEditor(element) : renderStylesView(element)}
        </div>
    `;
}

function renderStylesView(element) {
    const editable = exportFormat === "css";

    const scopes = editable
        ? [
              ["element", "This element"],
              ["page", "Whole page"],
          ]
        : [
              ["element", "This element"],
              ["all", "All changes"],
          ];
    const active = editable ? codeScope : codeOutputScope;

    const scopeButtons = scopes
        .map(
            ([id, label]) =>
                `<button type="button" data-code-scope="${id}" class="${active === id ? "is-active" : ""}">${label}</button>`,
        )
        .join("");

    let body;

    if (editable) {
        const value = codeScope === "page" ? pageCSS : formatInlineStyle(element);

        body = `
            ${renderCodeEditor(
                "devstyle-css-code",
                value,
                codeScope === "page" ? "css" : "css-inline",
                codeScope === "page"
                    ? "/* Any CSS for this page */\n.header {\n  background: #111;\n}"
                    : "color: red;\npadding: 12px;",
            )}
            <div class="devstyle-code-hint" id="devstyle-code-hint">
                ${codeScope === "page" ? "Your own CSS for this page, applied as you type and saved." : "Type CSS for this element. It applies as you type, like the Edit controls."}
            </div>
        `;
    } else {
        const output = getCodeOutput(element);

        body = output
            ? `<pre class="devstyle-code-output" id="devstyle-code-output"><code>${highlightOutput(output)}</code></pre>
               <div class="devstyle-code-hint">Converted from your changes. Switch to CSS to type code.</div>`
            : `<div class="devstyle-code-empty">No changes ${codeOutputScope === "all" ? "on this page" : "on this element"} yet. Edit styles, or switch to CSS to type them.</div>`;
    }

    return `
        <div class="devstyle-code-bar">
            ${renderFormatChips()}
        </div>
        <div class="devstyle-code-subbar">
            <div class="devstyle-scope" role="group" aria-label="Scope">${scopeButtons}</div>
            <button type="button" class="devstyle-text-button" id="devstyle-code-copy" title="Copy">${icon("copy", 14)}<span>Copy</span></button>
        </div>
        <div class="devstyle-code-field">${body}</div>
    `;
}

function getCodeOutput(element) {
    if (codeOutputScope === "all") {
        return getChangedElements()
            .map((el) => buildExport(el, exportFormat, true))
            .filter(Boolean)
            .join("\n\n");
    }

    return buildExport(element, exportFormat, false);
}

function highlightOutput(code) {
    if (exportFormat === "bootstrap") return highlightHTML(code);
    if (exportFormat === "css") return highlightCSS(code);

    return escapeCode(code)
        .replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g, '<span class="ds-tok-comment">$1</span>')
        .replace(/("[^"\n]*")/g, '<span class="ds-tok-string">$1</span>');
}

function setupCodeTab(element) {
    panel.querySelectorAll("[data-code-view]").forEach((button) => {
        button.addEventListener("click", () => {
            if (button.dataset.codeView === codeView) return;
            codeView = button.dataset.codeView;
            refreshEditor();
        });
    });

    if (codeView === "html") {
        setupHTMLEditor(element);
        return;
    }

    panel.querySelectorAll("[data-code-scope]").forEach((button) => {
        button.addEventListener("click", () => {
            const scope = button.dataset.codeScope;
            if (exportFormat === "css") {
                if (scope === codeScope) return;
                codeScope = scope;
            } else {
                if (scope === codeOutputScope) return;
                codeOutputScope = scope;
            }
            refreshEditor();
        });
    });

    uiById("devstyle-code-copy")?.addEventListener("click", () => copyCodeView(element));

    const textarea = uiById("devstyle-css-code");

    if (!textarea) return;

    let timer = null;

    setupCodeEditor(textarea, codeScope === "page" ? "css" : "css-inline", (value) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (codeScope === "page") {
                changePageCSS(value);
                return;
            }

            const list = diffInlineStyle(element, value);

            if (list.length) {
                applyInlineValues(list, { rememberOriginals: true });
                loadFontsForValues(
                    list.filter((c) => c.prop === "font-family").map((c) => c.value.value),
                );
                updateChangeUI();
            }
        }, CODE_APPLY_DELAY_MS);
    });

    if (editingState && codeScope === "element") {
        uiById("devstyle-code-hint").textContent =
            `Code edits the normal state, not :${editingState}.`;
    }
}

async function copyCodeView(element) {
    let text;

    if (exportFormat !== "css") {
        text = getCodeOutput(element);
    } else if (codeScope === "page") {
        text = pageCSS;
    } else {
        // A full rule with the selector is what you paste into a project.
        text =
            buildCSSRule(element) ||
            `${getUniqueSelector(element)} {\n${formatInlineStyle(element).replace(/^/gm, "    ")}\n}`;
    }

    if (!text.trim()) {
        setStatus("Nothing to copy yet");
        return;
    }

    if (await copyText(text, `${EXPORT_FORMATS[exportFormat].label} copied`)) {
        flashCopied(uiById("devstyle-code-copy")?.querySelector("span"));
    }
}

// Keeps the editor in step with changes from the controls,
// unless you're typing in it.
function refreshCodeSection() {
    if (!selectedElement || panelTab !== "code" || codeView !== "styles") return;

    const textarea = uiById("devstyle-css-code");

    if (textarea) {
        if (uiRoot?.activeElement === textarea) return;

        const value = codeScope === "page" ? pageCSS : formatInlineStyle(selectedElement);

        if (textarea.value !== value) {
            textarea.value = value;
            textarea.dispatchEvent(new Event("devstyle-refresh"));
        }

        return;
    }

    const output = uiById("devstyle-code-output");

    if (output) {
        output.querySelector("code").innerHTML = highlightOutput(getCodeOutput(selectedElement));
    }
}
