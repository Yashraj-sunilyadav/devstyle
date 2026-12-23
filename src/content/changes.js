// =====================================================
// CHANGE TRACKER
//
// Every style edit goes through applyStyle(). It:
// - remembers each property's original inline value the
//   first time DevStyle touches it (for reset and copy)
// - records an undo entry (rapid edits from one control
//   are merged into a single entry)
//
// An entry is a list of { element, prop, before, after }
// where before/after are { value, priority } inline values.
// Edits that are not styles (text, HTML, removed elements,
// page CSS) carry dom: true and their own undo()/redo().
// =====================================================

// element -> Map(prop -> original inline value)
const originalStyles = new Map();

const undoStack = [];

const redoStack = [];

const HISTORY_LIMIT = 200;

const MERGE_WINDOW_MS = 1200;

function toKebabCase(property) {
    if (property.startsWith("--") || property.includes("-")) {
        return property;
    }

    return property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function readInline(element, prop) {
    return {
        value: element.style.getPropertyValue(prop),
        priority: element.style.getPropertyPriority(prop),
    };
}

function writeInline(element, prop, { value, priority }) {
    if (value) {
        element.style.setProperty(prop, value, priority);
    } else {
        element.style.removeProperty(prop);
    }
}

// A change targets inline styles (state: null) or a state rule.
function readStyle(element, prop, state = null) {
    return state ? readState(element, state, prop) : readInline(element, prop);
}

function writeStyle(element, prop, value, state = null) {
    if (state) {
        writeState(element, state, prop, value);
    } else {
        writeInline(element, prop, value);
    }
}

function rememberOriginal(element, prop) {
    if (!originalStyles.has(element)) {
        originalStyles.set(element, new Map());
    }

    const originals = originalStyles.get(element);

    if (!originals.has(prop)) {
        originals.set(prop, readInline(element, prop));
    }
}

// styles: { camelOrKebabProperty: value }. A null/undefined
// value is skipped; an empty string removes the property.
// mergeKey: edits with the same key in quick succession
// (typing, dragging a slider, a move drag) become one undo step.
function applyStyle(element, styles, mergeKey = null) {
    if (!element) {
        return;
    }

    const changes = [];

    // While a state (:hover...) is selected, edits go to its rule.
    const state = editingState;

    for (const [property, value] of Object.entries(styles)) {
        if (value === null || value === undefined) {
            continue;
        }

        const prop = toKebabCase(property);

        let before;
        let after;

        if (state) {
            if (!isValidStateValue(prop, String(value))) {
                continue;
            }

            before = readState(element, state, prop);
            writeState(element, state, prop, { value: String(value), priority: "" });
            after = readState(element, state, prop);
        } else {
            rememberOriginal(element, prop);

            before = readInline(element, prop);

            element.style.setProperty(prop, String(value));

            // Invalid values are ignored by the browser, so read
            // back what was actually applied.
            after = readInline(element, prop);
        }

        if (before.value !== after.value || before.priority !== after.priority) {
            changes.push({ element, prop, state, before, after });
        }
    }

    if (changes.length) {
        recordHistory(changes, mergeKey);
        scheduleSave();
    }

    updateChangeUI();
}

function recordHistory(changes, mergeKey) {
    const now = Date.now();
    const last = undoStack[undoStack.length - 1];

    const canMerge =
        mergeKey &&
        last &&
        last.mergeKey === mergeKey &&
        now - last.time < MERGE_WINDOW_MS &&
        last.changes[0]?.element === changes[0].element;

    if (canMerge) {
        for (const change of changes) {
            const existing = last.changes.find(
                (c) =>
                    c.element === change.element &&
                    c.prop === change.prop &&
                    c.state === change.state,
            );

            if (existing) {
                existing.after = change.after;
                if (change.dom) existing.redo = change.redo;
            } else {
                last.changes.push(change);
            }
        }

        last.time = now;
    } else {
        undoStack.push({ changes, mergeKey, time: now });

        if (undoStack.length > HISTORY_LIMIT) {
            undoStack.shift();
        }
    }

    redoStack.length = 0;
}

// Writes several values as one undoable step (used by resets
// and by re-applying saved changes, which also needs originals).
function applyInlineValues(list, { rememberOriginals = false } = {}) {
    const changes = [];

    for (const { element, prop, value, state = null } of list) {
        if (rememberOriginals && !state) {
            rememberOriginal(element, prop);
        }

        const before = readStyle(element, prop, state);

        if (before.value === value.value && before.priority === value.priority) {
            continue;
        }

        writeStyle(element, prop, value, state);

        changes.push({ element, prop, state, before, after: readStyle(element, prop, state) });
    }

    if (changes.length) {
        recordHistory(changes, null);
        scheduleSave();
    }

    return changes.length;
}

// =====================================================
// UNDO / REDO
// =====================================================

function undoChange() {
    const entry = undoStack.pop();

    if (!entry) {
        setStatus("Nothing to undo");
        return;
    }

    for (const change of [...entry.changes].reverse()) {
        if (change.dom) change.undo();
        else writeStyle(change.element, change.prop, change.before, change.state);
    }

    redoStack.push(entry);

    scheduleSave();

    afterHistoryJump(entry, "Undone");
}

function redoChange() {
    const entry = redoStack.pop();

    if (!entry) {
        setStatus("Nothing to redo");
        return;
    }

    for (const change of entry.changes) {
        if (change.dom) change.redo();
        else writeStyle(change.element, change.prop, change.after, change.state);
    }

    // Never merge new edits into a redone entry.
    entry.mergeKey = null;

    undoStack.push(entry);

    scheduleSave();

    afterHistoryJump(entry, "Redone");
}

function afterHistoryJump(entry, label) {
    const props = [
        ...new Set(entry.changes.map((c) => (c.state ? `${c.prop}:${c.state}` : c.prop))),
    ];

    refreshEditor();

    setStatus(`${label}: ${props.slice(0, 3).join(", ")}${props.length > 3 ? "…" : ""}`);
}

// =====================================================
// RESET
// =====================================================

const EMPTY_STYLE = { value: "", priority: "" };

function resetProperty(element, prop, state = null) {
    const original = state ? EMPTY_STYLE : originalStyles.get(element)?.get(prop);

    if (!original) {
        return;
    }

    if (applyInlineValues([{ element, prop, state, value: original }])) {
        refreshEditor();
        setStatus(`Reset ${state ? `:${state} ` : ""}${prop}`);
    }
}

// Everything that would put an element back to how the page had it.
function getResetList(element) {
    const list = [...(originalStyles.get(element) || [])].map(([prop, value]) => ({
        element,
        prop,
        value,
    }));

    for (const { state, prop } of getChangedStateProperties(element)) {
        list.push({ element, prop, state, value: EMPTY_STYLE });
    }

    return list;
}

function resetElement(element) {
    const list = getResetList(element);

    if (resetDomEdit(element)) {
        applyInlineValues(list);
        refreshEditor();
        setStatus("Element reset");
        return;
    }

    if (!list.length) {
        setStatus("This element has no changes");
        return;
    }

    const count = applyInlineValues(list);

    refreshEditor();

    setStatus(count ? "Element reset" : "This element has no changes");
}

function resetAllChanges() {
    const elements = new Set([...originalStyles.keys(), ...stateStyles.keys()]);

    const list = [...elements]
        .filter((element) => element.isConnected)
        .flatMap((element) => getResetList(element));

    let count = applyInlineValues(list);

    count += resetAllDomEdits();

    refreshEditor();

    setStatus(count ? "All changes reset" : "No changes to reset");
}

// =====================================================
// READING CHANGES
// =====================================================

// Properties whose inline value now differs from the
// original. Each: { prop, value, priority, original }.
function getChangedProperties(element) {
    const originals = originalStyles.get(element);

    if (!originals || !element.isConnected) {
        return [];
    }

    const changed = [];

    for (const [prop, original] of originals) {
        const current = readInline(element, prop);

        if (current.value !== original.value || current.priority !== original.priority) {
            changed.push({ prop, ...current, original: original.value });
        }
    }

    return changed;
}

// Every element with inline or state changes.
function getChangedElements() {
    const elements = new Set([...originalStyles.keys(), ...stateStyles.keys()]);

    const styled = [...elements].filter(
        (element) =>
            getChangedProperties(element).length || getChangedStateProperties(element).length,
    );

    // Elements whose text or HTML was edited count too.
    return [...new Set([...styled, ...getDomEditedElements()])];
}

function countChanges(element) {
    return (
        getChangedProperties(element).length +
        getChangedStateProperties(element).length +
        (isDomEdited(element) ? 1 : 0)
    );
}

// =====================================================
// UI
// =====================================================

function setStatus(message, resetAfter = 1800) {
    const status = uiById("devstyle-status");

    if (!status) {
        return;
    }

    status.textContent = message;
    status.parentElement?.classList.add("is-status");

    clearTimeout(setStatus.timer);

    setStatus.timer = setTimeout(() => {
        if (status.isConnected) {
            status.textContent = "";
            status.parentElement?.classList.remove("is-status");
        }
    }, resetAfter);
}

function renderChangesCategory() {
    return `
        <section class="devstyle-category" data-category="changes">
            <button class="devstyle-category-header" data-category-toggle="changes" type="button">
                <span class="devstyle-category-left">
                    <span class="devstyle-category-icon">${icon("history")}</span>
                    <span>Changes</span>
                    <span class="devstyle-changes-badge" id="devstyle-changes-badge"></span>
                </span>
                <span class="devstyle-arrow">${icon("chevron")}</span>
            </button>

            <div class="devstyle-category-content" data-category-content="changes">
                <div id="devstyle-changes-list" class="devstyle-changes-list"></div>
            </div>
        </section>
    `;
}

function renderChangesList(element) {
    const changed = [
        ...getChangedProperties(element).map((change) => ({ ...change, state: null })),
        ...getChangedStateProperties(element).map((change) => ({ ...change, original: "" })),
    ];

    const otherElements = getChangedElements().filter((el) => el !== element);

    let html = "";

    if (isDomEdited(element)) {
        html += `
            <div class="devstyle-change-row">
                <code class="devstyle-change-prop">content</code>
                <span class="devstyle-change-values"><span class="devstyle-change-new">text / HTML edited</span></span>
                <button type="button" class="devstyle-change-reset" data-reset-dom title="Put back the original content">↺</button>
            </div>
        `;
    }

    if (changed.length) {
        html += changed
            .map(
                ({ prop, value, original, state }) => `
                    <div class="devstyle-change-row">
                        <code class="devstyle-change-prop">${escapeHTML(prop)}${
                            state ? `<span class="devstyle-change-state">:${state}</span>` : ""
                        }</code>
                        <span class="devstyle-change-values">
                            <span class="devstyle-change-old">${escapeHTML(original || "—")}</span>
                            →
                            <span class="devstyle-change-new">${escapeHTML(value || "removed")}</span>
                        </span>
                        <button
                            type="button"
                            class="devstyle-change-reset"
                            data-reset-property="${escapeAttribute(prop)}"
                            data-reset-state="${state || ""}"
                            title="Reset ${state ? `:${state} ` : ""}${escapeAttribute(prop)}"
                        >↺</button>
                    </div>
                `,
            )
            .join("");
    } else if (!isDomEdited(element)) {
        html += `<div class="devstyle-changes-empty">No changes on this element yet.</div>`;
    }

    if (otherElements.length) {
        html += `<div class="devstyle-changes-subtitle">Also edited on this page</div>`;

        html += otherElements
            .map(
                (el, index) => `
                    <button type="button" class="devstyle-changed-element" data-select-changed="${index}">
                        <span>${getElementName(el)}</span>
                        <span>${countChanges(el)}</span>
                    </button>
                `,
            )
            .join("");
    }

    if (changed.length || otherElements.length) {
        html += `<div class="devstyle-changes-saved">Saved on this computer for this page. Reset all to forget them.</div>`;

        html += `
            <button type="button" class="devstyle-reset-all" id="devstyle-reset-all">
                Reset all changes on this page
            </button>
        `;
    }

    return { html, otherElements };
}

// Updates counts, buttons and the Changes list in place
// (no re-render, so focused inputs keep their focus).
function updateChangeUI() {
    if (!panel || !selectedElement) {
        return;
    }

    const changedCount = countChanges(selectedElement);

    const totalElements = getChangedElements().length;

    const badge = uiById("devstyle-changes-badge");

    if (badge) {
        badge.textContent = changedCount ? String(changedCount) : "";
    }

    const count = uiById("devstyle-change-count");

    if (count) {
        count.textContent = totalElements
            ? `${changedCount} here · ${totalElements} element${totalElements === 1 ? "" : "s"} edited`
            : "No changes yet";
    }

    const undoButton = uiById("devstyle-undo");
    const redoButton = uiById("devstyle-redo");
    const resetButton = uiById("devstyle-reset-element");
    const copyAllButton = uiById("devstyle-copy-all");

    if (undoButton) undoButton.disabled = undoStack.length === 0;
    if (redoButton) redoButton.disabled = redoStack.length === 0;
    if (resetButton) resetButton.disabled = changedCount === 0;
    if (copyAllButton) copyAllButton.disabled = totalElements === 0 && !hasPageCSS();

    updateContrast();

    updateStateBar(selectedElement);

    updateElementTools();

    const list = uiById("devstyle-changes-list");

    if (!list) {
        return;
    }

    const { html, otherElements } = renderChangesList(selectedElement);

    list.innerHTML = html;

    list.querySelectorAll("[data-reset-property]").forEach((button) => {
        button.addEventListener("click", () => {
            resetProperty(
                selectedElement,
                button.dataset.resetProperty,
                button.dataset.resetState || null,
            );
        });
    });

    list.querySelector("[data-reset-dom]")?.addEventListener("click", () => {
        if (resetDomEdit(selectedElement)) {
            refreshEditor();
            setStatus("Content reset");
        }
    });

    list.querySelectorAll("[data-select-changed]").forEach((button) => {
        const target = otherElements[Number(button.dataset.selectChanged)];

        button.addEventListener("mouseenter", () => highlightLayoutElement(target));
        button.addEventListener("mouseleave", () => clearLayoutHighlight());
        button.addEventListener("click", () => {
            clearLayoutHighlight();
            showEditor(target);
        });
    });

    uiById("devstyle-reset-all")?.addEventListener("click", resetAllChanges);
}

function setupHistoryControls(element) {
    uiById("devstyle-undo")?.addEventListener("click", undoChange);

    uiById("devstyle-redo")?.addEventListener("click", redoChange);

    uiById("devstyle-reset-element")?.addEventListener("click", () => resetElement(element));

    updateChangeUI();
}

// Re-renders the panel so every control shows the current
// values, keeping open sections, scroll and search as they were.
function refreshEditor() {
    if (!panel || !selectedElement) {
        return;
    }

    if (!selectedElement.isConnected) {
        updateChangeUI();
        return;
    }

    const openCategories = [...panel.querySelectorAll(".devstyle-category.is-open")].map(
        (category) => category.dataset.category,
    );

    const content = uiById("devstyle-content");
    const scrollTop = content ? content.scrollTop : 0;

    const search = uiById("devstyle-search-input");
    const searchValue = search ? search.value : "";

    // Code and Export scroll on their own.
    const tabScroll = panel.querySelector(".devstyle-tab-panel:not([hidden]).devstyle-tab-scroll");
    const tabScrollTop = tabScroll ? tabScroll.scrollTop : 0;

    showEditor(selectedElement);

    // The panel is rebuilt, not opened: no entrance animation.
    panel.classList.add("is-refresh");

    const newTabScroll = panel.querySelector(
        ".devstyle-tab-panel:not([hidden]).devstyle-tab-scroll",
    );
    if (newTabScroll) newTabScroll.scrollTop = tabScrollTop;

    for (const id of openCategories) {
        const category = panel.querySelector(`[data-category="${id}"]`);

        if (!category) {
            continue;
        }

        category.classList.add("is-open", "was-open");

        const categoryContent = category.querySelector("[data-category-content]");
        if (categoryContent) categoryContent.style.display = "grid";
    }

    const newContent = uiById("devstyle-content");
    if (newContent) newContent.scrollTop = scrollTop;

    const newSearch = uiById("devstyle-search-input");
    if (newSearch && searchValue) {
        newSearch.value = searchValue;
        newSearch.dispatchEvent(new Event("input"));
    }
}
