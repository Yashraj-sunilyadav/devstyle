// =====================================================
// CONTENT EDITS
//
// - Edit text: double-click text (or the toolbar button) and type.
// - Edit HTML: the HTML section shows the element's markup;
//   Apply writes it back to the page.
// - Hide: display: none !important, so the element can be shown
//   again. It's a normal style change (undo, saved, exported).
// - Remove: takes the element out of the page. A comment marks
//   its place so it can be put back exactly where it was.
//
// All of these are undoable and saved with the page's changes.
// =====================================================

// original element -> { selector, original: snapshot, node }
// node is the element on the page now: the same element, or the
// one that replaced it when the HTML changed its tag.
const domEdits = new Map();

// { element, marker, selector, label }
const removedElements = [];

let textEditing = null;

const NOT_TEXT = new Set([
    "img",
    "input",
    "textarea",
    "select",
    "video",
    "audio",
    "iframe",
    "canvas",
    "svg",
    "br",
    "hr",
    "embed",
    "object",
    "picture",
    "source",
    "meta",
    "link",
    "script",
    "style",
    "html",
    "head",
]);

// Attributes DevStyle itself adds; never part of the page's HTML.
function isOwnAttribute(name) {
    return name.startsWith("data-devstyle") || name === "contenteditable";
}

// The parts of an element that content edits change. Styles are
// left out: they belong to the style tracker.
function takeSnapshot(element) {
    const attributes = {};

    for (const { name, value } of element.attributes) {
        if (name !== "style" && !isOwnAttribute(name)) {
            attributes[name] = value;
        }
    }

    return { tag: element.tagName.toLowerCase(), attributes, inner: element.innerHTML };
}

function sameSnapshot(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
}

// Trusted Types pages (some Google sites) refuse plain strings
// for innerHTML. A policy of our own is allowed on most of them.
let htmlPolicy;

function toTrustedHTML(html) {
    if (htmlPolicy === undefined) {
        htmlPolicy = null;

        try {
            if (window.trustedTypes?.createPolicy) {
                htmlPolicy = window.trustedTypes.createPolicy("devstyle", { createHTML: (s) => s });
            }
        } catch {
            htmlPolicy = null;
        }
    }

    return htmlPolicy ? htmlPolicy.createHTML(html) : html;
}

function setInnerHTML(element, html) {
    element.innerHTML = toTrustedHTML(html);
}

function applySnapshot(element, snapshot) {
    for (const { name } of [...element.attributes]) {
        if (name !== "style" && !isOwnAttribute(name) && !(name in snapshot.attributes)) {
            element.removeAttribute(name);
        }
    }

    for (const [name, value] of Object.entries(snapshot.attributes)) {
        if (element.getAttribute(name) !== value) {
            element.setAttribute(name, value);
        }
    }

    if (element.innerHTML !== snapshot.inner) {
        setInnerHTML(element, snapshot.inner);
    }
}

// Remembers how an element looked before its first content edit.
function trackDomEdit(element) {
    if (!domEdits.has(element)) {
        domEdits.set(element, {
            selector: getUniqueSelector(element),
            original: takeSnapshot(element),
            node: element,
        });
    }

    return domEdits.get(element);
}

// Finds the tracking entry for an element on the page now.
function findDomEdit(node) {
    for (const [element, entry] of domEdits) {
        if (entry.node === node || element === node) {
            return [element, entry];
        }
    }

    return [null, null];
}

function isDomEdited(node) {
    const [element, entry] = findDomEdit(node);

    if (!entry || !entry.node.isConnected) {
        return false;
    }

    return entry.node !== element || !sameSnapshot(takeSnapshot(entry.node), entry.original);
}

function getDomEditedElements() {
    return [...domEdits.values()].map((entry) => entry.node).filter((node) => isDomEdited(node));
}

function recordDomChange(change) {
    recordHistory([{ state: null, dom: true, before: {}, after: {}, ...change }], null);
    scheduleSave();
    updateChangeUI();
}

// Puts the original content back (one undo step).
// Returns true if anything changed.
function resetDomEdit(node) {
    const [element, entry] = findDomEdit(node);

    if (!entry || !isDomEdited(node)) {
        return false;
    }

    if (entry.node !== element) {
        replaceTrackedNode(element, entry, element);
    } else {
        const before = takeSnapshot(element);

        applySnapshot(element, entry.original);

        const after = takeSnapshot(element);

        recordDomChange({
            element,
            prop: "content",
            undo: () => applySnapshot(element, before),
            redo: () => applySnapshot(element, after),
        });
    }

    return true;
}

function resetAllDomEdits() {
    let count = 0;

    for (const entry of [...domEdits.values()]) {
        if (resetDomEdit(entry.node)) count++;
    }

    for (const item of getRemovedItems()) {
        restoreRemoved(item, { quiet: true });
        count++;
    }

    return count;
}

// Swaps the node on the page for another (used when the HTML
// editor changes the tag, and to undo that).
function replaceTrackedNode(element, entry, next) {
    const previous = entry.node;

    const swap = (from, to) => {
        if (from.isConnected) from.replaceWith(to);
        entry.node = to;
        if (selectedElement === from) showEditor(to);
    };

    swap(previous, next);

    recordDomChange({
        element,
        prop: "html",
        undo: () => swap(next, previous),
        redo: () => swap(previous, next),
    });
}

// =====================================================
// EDIT TEXT
// =====================================================

let editSheet = null;

// Outline for the element being edited, added to the page as an
// adopted stylesheet (not blocked by the page's CSP).
function ensureEditSheet() {
    if (editSheet) return;

    editSheet = new CSSStyleSheet();
    editSheet.replaceSync(`
        [data-devstyle-editing] {
            outline: 2px solid #6366f1 !important;
            outline-offset: 3px !important;
            cursor: text !important;
            -webkit-user-select: text !important;
            user-select: text !important;
        }
    `);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, editSheet];
}

function canEditText(element) {
    return (
        element &&
        element.nodeType === 1 &&
        !NOT_TEXT.has(element.tagName.toLowerCase()) &&
        !element.closest("svg") &&
        element !== document.body
    );
}

function startTextEdit(target = selectedElement) {
    if (textEditing) {
        finishTextEdit(true);
    }

    if (!canEditText(target)) {
        setStatus("This element has no text to edit");
        return;
    }

    ensureEditSheet();

    const owner = target;

    textEditing = {
        element: owner,
        before: takeSnapshot(owner),
        onKey: (event) => {
            event.stopPropagation();

            if (event.key === "Escape") {
                event.preventDefault();
                finishTextEdit(false);
            } else if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                finishTextEdit(true);
            }
        },
        onBlur: () => finishTextEdit(true),
    };

    owner.setAttribute("contenteditable", "plaintext-only");
    owner.setAttribute("data-devstyle-editing", "");
    owner.addEventListener("keydown", textEditing.onKey, true);
    owner.addEventListener("blur", textEditing.onBlur);
    owner.focus();

    const range = document.createRange();
    range.selectNodeContents(owner);
    const selection = document.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    uiById("devstyle-edit-text")?.classList.add("is-active");
    setStatus("Type to edit · Enter to finish · Shift+Enter new line · Esc to cancel", 6000);
}

function finishTextEdit(commit) {
    const editing = textEditing;

    if (!editing) return;

    textEditing = null;

    const { element, before } = editing;

    element.removeEventListener("keydown", editing.onKey, true);
    element.removeEventListener("blur", editing.onBlur);
    element.removeAttribute("contenteditable");
    element.removeAttribute("data-devstyle-editing");
    document.getSelection()?.removeAllRanges();

    uiById("devstyle-edit-text")?.classList.remove("is-active");

    if (!commit) {
        applySnapshot(element, before);
        setStatus("Text edit cancelled");
        return;
    }

    const after = takeSnapshot(element);

    if (sameSnapshot(before, after)) {
        return;
    }

    // Remember the original before this first edit.
    if (!findDomEdit(element)[1]) {
        domEdits.set(element, {
            selector: getSelectorFromSnapshot(element, before),
            original: before,
            node: element,
        });
    }

    recordDomChange({
        element,
        prop: "text",
        undo: () => applySnapshot(element, before),
        redo: () => applySnapshot(element, after),
    });

    setStatus("Text updated");

    refreshHTMLEditor();
}

// The selector has to match the element as the page first had
// it, which is how it will be found again after a reload.
function getSelectorFromSnapshot(element, snapshot) {
    const now = takeSnapshot(element);

    applySnapshot(element, snapshot);
    const selector = getUniqueSelector(element);
    applySnapshot(element, now);

    return selector;
}

// Double-click text inside the selected element to edit it.
document.addEventListener(
    "dblclick",
    (event) => {
        if (
            !panel ||
            !selectedElement ||
            inspecting ||
            movingElement ||
            isDevStyleUI(event.target)
        ) {
            return;
        }

        const target = event.target;

        if (target.nodeType !== 1 || !selectedElement.contains(target) || textEditing) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        startTextEdit(canEditText(target) ? target : selectedElement);
    },
    true,
);

// =====================================================
// EDIT HTML
// =====================================================

function cleanOuterHTML(element) {
    const copy = element.cloneNode(true);

    for (const node of [copy, ...copy.querySelectorAll("*")]) {
        for (const { name } of [...node.attributes]) {
            if (isOwnAttribute(name)) node.removeAttribute(name);
        }
    }

    return copy.outerHTML;
}

function parseSingleElement(html) {
    const template = document.createElement("template");

    setInnerHTML(template, html.trim());

    const elements = [...template.content.childNodes].filter(
        (node) => node.nodeType === 1 || (node.nodeType === 3 && node.textContent.trim()),
    );

    if (elements.length !== 1 || elements[0].nodeType !== 1) {
        throw new Error("The HTML must have exactly one outer element.");
    }

    return elements[0];
}

function renderHTMLCategory(element) {
    return `
        <section class="devstyle-category" data-category="html">
            <button class="devstyle-category-header" data-category-toggle="html" type="button">
                <span class="devstyle-category-left">
                    <span class="devstyle-category-icon">${icon("code")}</span>
                    <span>HTML</span>
                </span>
                <span class="devstyle-arrow">${icon("chevron")}</span>
            </button>

            <div class="devstyle-category-content" data-category-content="html">
                <div class="devstyle-code-field">
                    ${renderCodeEditor("devstyle-html-code", cleanOuterHTML(element), "html")}
                </div>
                <div class="devstyle-code-actions">
                    <span class="devstyle-code-hint" id="devstyle-html-hint">Edit tags, classes, attributes or text.</span>
                    <button type="button" class="devstyle-text-button" id="devstyle-html-copy" title="Copy this element's HTML">${icon("copy", 14)}<span>Copy</span></button>
                    <button type="button" class="devstyle-mini-primary" id="devstyle-html-apply" disabled>Apply</button>
                </div>
            </div>
        </section>
    `;
}

function setupHTMLEditor(element) {
    const textarea = uiById("devstyle-html-code");

    if (!textarea) return;

    setupCodeEditor(textarea, "html", () => {
        uiById("devstyle-html-apply").disabled = false;
        uiById("devstyle-html-hint").textContent = "Not applied yet · Ctrl+Enter to apply";
    });

    textarea.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            applyHTMLEdit(element, textarea.value);
        }
    });

    uiById("devstyle-html-apply").addEventListener("click", () =>
        applyHTMLEdit(element, textarea.value),
    );

    uiById("devstyle-html-copy").addEventListener("click", () =>
        copyText(cleanOuterHTML(element), "HTML copied"),
    );
}

// Rewrites the editor after the element changed some other way.
function refreshHTMLEditor() {
    const textarea = uiById("devstyle-html-code");

    if (!textarea || !selectedElement || uiRoot?.activeElement === textarea) {
        return;
    }

    textarea.value = cleanOuterHTML(selectedElement);
    textarea.dispatchEvent(new Event("devstyle-refresh"));
}

function applyHTMLEdit(element, html) {
    let parsed;

    try {
        parsed = parseSingleElement(html);
    } catch (error) {
        setStatus(
            error.message.includes("outer")
                ? error.message
                : "This page doesn't allow HTML editing",
            4000,
        );
        return;
    }

    const [tracked] = findDomEdit(element);
    const original = tracked || element;

    if (parsed.tagName === element.tagName) {
        const entry = trackDomEdit(original);
        const before = takeSnapshot(element);
        const after = takeSnapshot(parsed);

        // A changed style attribute goes through the style tracker.
        const styleChanges = diffInlineStyle(element, parsed.getAttribute("style") || "");

        if (!sameSnapshot(before, after)) {
            applySnapshot(element, after);

            recordDomChange({
                element,
                prop: "html",
                undo: () => applySnapshot(element, before),
                redo: () => applySnapshot(element, after),
            });
        }

        if (styleChanges.length) {
            applyInlineValues(styleChanges, { rememberOriginals: true });
        }

        if (!domEdits.get(original)) domEdits.set(original, entry);
        refreshEditor();
        setStatus("HTML applied");
        return;
    }

    // A different tag means a different element.
    const entry = trackDomEdit(original);
    parsed.removeAttribute("contenteditable");
    replaceTrackedNode(original, entry, parsed);
    setStatus(`Changed to <${parsed.tagName.toLowerCase()}>`);
}

// =====================================================
// HIDE / REMOVE
// =====================================================

function isHiddenByDevStyle(element) {
    if (!element.isConnected) return false;

    const now = readInline(element, "display");
    const original = originalStyles.get(element)?.get("display");

    return now.value === "none" && original && original.value !== "none";
}

function hideElement(element = selectedElement) {
    if (!element) return;

    if (isHiddenByDevStyle(element)) {
        showHidden(element);
        return;
    }

    applyInlineValues(
        [{ element, prop: "display", value: { value: "none", priority: "important" } }],
        { rememberOriginals: true },
    );

    clearLayoutHighlight();
    updateChangeUI();
    setStatus("Hidden · find it in Hidden elements to show it again", 3000);
}

function showHidden(element) {
    resetProperty(element, "display");
    setStatus("Shown again");
}

function removeElement(element = selectedElement) {
    if (!element || element === document.body || element === document.documentElement) {
        setStatus("This element can't be removed");
        return;
    }

    if (textEditing?.element === element) finishTextEdit(true);

    const marker = document.createComment(" devstyle: removed element ");
    const item = {
        element,
        marker,
        selector: getUniqueSelector(element),
        label: getElementLabel(element),
    };
    const parent = element.parentElement;

    element.replaceWith(marker);
    removedElements.push(item);

    recordDomChange({
        element,
        prop: "removed",
        undo: () => marker.isConnected && marker.replaceWith(element),
        redo: () => element.isConnected && element.replaceWith(marker),
    });

    // Keep editing something that still exists.
    if (selectedElement === element && parent) {
        showEditor(parent);
    }

    setStatus("Removed · find it in Hidden elements to put it back", 3000);
}

function getRemovedItems() {
    return removedElements.filter((item) => item.marker.isConnected && !item.element.isConnected);
}

function restoreRemoved(item, { quiet = false } = {}) {
    if (!item.marker.isConnected) return;

    item.marker.replaceWith(item.element);

    recordDomChange({
        element: item.element,
        prop: "removed",
        undo: () => item.element.isConnected && item.element.replaceWith(item.marker),
        redo: () => item.marker.isConnected && item.marker.replaceWith(item.element),
    });

    if (!quiet) setStatus("Put back");
}

function getHiddenItems() {
    const hidden = [...originalStyles.keys()]
        .filter((element) => isHiddenByDevStyle(element))
        .map((element) => ({ kind: "hidden", element, label: getElementLabel(element) }));

    const removed = getRemovedItems().map((item) => ({ kind: "removed", ...item }));

    return [...hidden, ...removed];
}

function showAllHidden() {
    const items = getHiddenItems();

    if (!items.length) return;

    const hidden = items.filter((item) => item.kind === "hidden");

    applyInlineValues(
        hidden.map(({ element }) => ({
            element,
            prop: "display",
            value: originalStyles.get(element).get("display"),
        })),
    );

    for (const item of items.filter((i) => i.kind === "removed")) {
        restoreRemoved(item, { quiet: true });
    }

    refreshEditor();
    setStatus(`Showing ${items.length} element${items.length === 1 ? "" : "s"} again`);
}

function renderHiddenCategory() {
    return `
        <section class="devstyle-category" data-category="hidden">
            <button class="devstyle-category-header" data-category-toggle="hidden" type="button">
                <span class="devstyle-category-left">
                    <span class="devstyle-category-icon">${icon("eyeOff")}</span>
                    <span>Hidden elements</span>
                    <span class="devstyle-changes-badge" id="devstyle-hidden-badge"></span>
                </span>
                <span class="devstyle-arrow">${icon("chevron")}</span>
            </button>

            <div class="devstyle-category-content" data-category-content="hidden">
                <div id="devstyle-hidden-list" class="devstyle-hidden-list"></div>
            </div>
        </section>
    `;
}

function renderHiddenList() {
    const list = uiById("devstyle-hidden-list");
    const items = getHiddenItems();
    const badge = uiById("devstyle-hidden-badge");

    if (badge) badge.textContent = items.length ? String(items.length) : "";

    if (!list) return;

    if (!items.length) {
        list.innerHTML = `<div class="devstyle-changes-empty">Nothing hidden. Use ${icon("eye", 12)} to hide an element or ${icon("trash", 12)} to remove it; it shows up here so you can turn it back on.</div>`;
        return;
    }

    list.innerHTML =
        items
            .map(
                (item, index) => `
                <div class="devstyle-hidden-row" data-hidden-index="${index}">
                    <span class="devstyle-hidden-kind is-${item.kind}">${item.kind === "hidden" ? "Hidden" : "Removed"}</span>
                    <code class="devstyle-hidden-label" title="${escapeAttribute(item.label)}">${escapeHTML(item.label)}</code>
                    <button type="button" class="devstyle-switch" role="switch" aria-checked="false"
                        data-hidden-toggle="${index}" title="${item.kind === "hidden" ? "Show it again" : "Put it back"}"><span></span></button>
                </div>
            `,
            )
            .join("") +
        `<button type="button" class="devstyle-reset-all" id="devstyle-show-all">Show all (${items.length})</button>`;

    list.querySelectorAll("[data-hidden-toggle]").forEach((button) => {
        const item = items[Number(button.dataset.hiddenToggle)];

        button.addEventListener("click", () => {
            if (item.kind === "hidden") showHidden(item.element);
            else restoreRemoved(item);
            updateChangeUI();
        });
    });

    uiById("devstyle-show-all")?.addEventListener("click", showAllHidden);
}

// =====================================================
// ELEMENT TOOLBAR
// =====================================================

function renderElementTools() {
    const tool = (id, iconName, label, title) =>
        `<button type="button" id="${id}" class="devstyle-tool" title="${title}">${icon(iconName, 15)}<span>${label}</span></button>`;

    return `
        <div class="devstyle-tools" role="toolbar" aria-label="Element tools">
            ${tool("devstyle-edit-text", "type", "Text", "Edit text (or double-click text on the page)")}
            ${tool("devstyle-hide-element", "eye", "Hide", "Hide this element (it can be shown again)")}
            ${tool("devstyle-remove-element", "trash", "Remove", "Remove this element from the page (it can be put back)")}
            ${tool("devstyle-open-assets", "image", "Assets", "Download images, SVGs, videos and fonts from this page")}
        </div>
    `;
}

function setupElementTools(element) {
    uiById("devstyle-edit-text")?.addEventListener("mousedown", (event) => event.preventDefault());
    uiById("devstyle-edit-text")?.addEventListener("click", () => {
        if (textEditing) finishTextEdit(true);
        else startTextEdit(element);
    });
    uiById("devstyle-hide-element")?.addEventListener("click", () => hideElement(element));
    uiById("devstyle-remove-element")?.addEventListener("click", () => removeElement(element));
    uiById("devstyle-open-assets")?.addEventListener("click", openAssetsDialog);

    setupHTMLEditor(element);
    updateElementTools();
}

function updateElementTools() {
    const hideButton = uiById("devstyle-hide-element");

    if (hideButton && selectedElement) {
        const hidden = isHiddenByDevStyle(selectedElement);
        hideButton.classList.toggle("is-active", hidden);
        hideButton.querySelector("span").textContent = hidden ? "Show" : "Hide";
        hideButton.title = hidden
            ? "Show this element again"
            : "Hide this element (it can be shown again)";
    }

    renderHiddenList();
    refreshCodeSection();
    refreshHTMLEditor();
}

// =====================================================
// SAVING
// =====================================================

function serializeDomEdits() {
    const html = [];

    for (const [element, entry] of domEdits) {
        if (!isDomEdited(entry.node)) continue;

        html.push(
            entry.node === element
                ? { selector: entry.selector, snapshot: takeSnapshot(element) }
                : { selector: entry.selector, outer: cleanOuterHTML(entry.node) },
        );
    }

    const removed = getRemovedItems().map(({ selector, label }) => ({ selector, label }));

    return { html, removed };
}

function countSavedDomEdits(saved) {
    return (saved.html?.length || 0) + (saved.removed?.length || 0);
}

// Re-applies saved content edits. Returns { applied, missing }.
function reapplyDomEdits(saved) {
    let applied = 0;
    let missing = 0;

    const find = (selector) => {
        try {
            return document.querySelector(selector);
        } catch {
            return null;
        }
    };

    for (const edit of saved.html || []) {
        const element = find(edit.selector);

        if (!element) {
            missing++;
            continue;
        }

        try {
            const entry = trackDomEdit(element);

            if (edit.snapshot) {
                const before = takeSnapshot(element);
                applySnapshot(element, edit.snapshot);
                const after = takeSnapshot(element);
                recordDomChange({
                    element,
                    prop: "html",
                    undo: () => applySnapshot(element, before),
                    redo: () => applySnapshot(element, after),
                });
            } else {
                replaceTrackedNode(element, entry, parseSingleElement(edit.outer));
            }

            applied++;
        } catch {
            missing++;
        }
    }

    for (const { selector } of saved.removed || []) {
        const element = find(selector);

        if (element) {
            removeElement(element);
            applied++;
        } else {
            missing++;
        }
    }

    return { applied, missing };
}
