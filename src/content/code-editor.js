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

function formatInlineStyle(element) {
    const lines = [];

    for (const prop of element.style) {
        const value = element.style.getPropertyValue(prop);
        const priority = element.style.getPropertyPriority(prop);
        lines.push(`${prop}: ${value}${priority ? " !important" : ""};`);
    }

    return lines.join("\n");
}

// What to write so the element's inline style becomes `text`.
function diffInlineStyle(element, text) {
    const wanted = new Map(parseDeclarations(text).map((d) => [d.prop, d]));
    const list = [];

    for (const prop of [...element.style]) {
        if (!wanted.has(prop)) {
            list.push({ element, prop, value: { value: "", priority: "" } });
        }
    }

    for (const [prop, { value, priority }] of wanted) {
        const now = readInline(element, prop);

        if (now.value !== value || now.priority !== priority) {
            list.push({ element, prop, value: { value, priority } });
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

// ---------- Code section ----------

function renderCodeCategory(element) {
    const value = codeScope === "page" ? pageCSS : formatInlineStyle(element);

    return `
        <section class="devstyle-category" data-category="code">
            <button class="devstyle-category-header" data-category-toggle="code" type="button">
                <span class="devstyle-category-left">
                    <span class="devstyle-category-icon">${icon("braces")}</span>
                    <span>Code</span>
                    <span class="devstyle-changes-badge" id="devstyle-code-badge">${hasPageCSS() ? "page" : ""}</span>
                </span>
                <span class="devstyle-arrow">${icon("chevron")}</span>
            </button>

            <div class="devstyle-category-content" data-category-content="code">
                <div class="devstyle-segmented" role="tablist" aria-label="Code scope">
                    <button type="button" role="tab" data-code-scope="element" class="${codeScope === "element" ? "is-active" : ""}">This element</button>
                    <button type="button" role="tab" data-code-scope="page" class="${codeScope === "page" ? "is-active" : ""}">Whole page</button>
                </div>
                <div class="devstyle-code-field">
                    ${renderCodeEditor(
                        "devstyle-css-code",
                        value,
                        codeScope === "page" ? "css" : "css-inline",
                        codeScope === "page"
                            ? "/* Any CSS for this page */\n.header {\n  background: #111;\n}"
                            : "color: red;\npadding: 12px;",
                    )}
                </div>
                <div class="devstyle-code-hint" id="devstyle-code-hint">
                    ${codeScope === "page" ? "Applies to this page as you type. Saved with your changes." : "Applies as you type. Same changes as the controls above."}
                </div>
            </div>
        </section>
    `;
}

function setupCodeSection(element) {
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

    panel.querySelectorAll("[data-code-scope]").forEach((button) => {
        button.addEventListener("click", () => {
            if (button.dataset.codeScope === codeScope) return;
            codeScope = button.dataset.codeScope;
            refreshEditor();
            uiById("devstyle-css-code")?.focus();
        });
    });

    if (editingState && codeScope === "element") {
        uiById("devstyle-code-hint").textContent =
            `Code edits the normal state, not :${editingState}.`;
    }
}

// Keeps the editor in step with changes from the controls,
// unless you're typing in it.
function refreshCodeSection() {
    const textarea = uiById("devstyle-css-code");

    if (!textarea || !selectedElement || uiRoot?.activeElement === textarea) return;

    const value = codeScope === "page" ? pageCSS : formatInlineStyle(selectedElement);

    if (textarea.value !== value) {
        textarea.value = value;
        textarea.dispatchEvent(new Event("devstyle-refresh"));
    }

    const badge = uiById("devstyle-code-badge");
    if (badge) badge.textContent = hasPageCSS() ? "page" : "";
}
