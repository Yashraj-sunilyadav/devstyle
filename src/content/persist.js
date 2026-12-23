// =====================================================
// SAVED CHANGES
//
// Changes are saved per page (origin + path) in
// chrome.storage.local, on this computer only. Next time
// DevStyle starts on that page it offers to re-apply them.
// Re-applied changes are normal changes: undo, reset and
// copy all work on them.
// =====================================================

const SAVE_DELAY_MS = 400;

let saveTimer = null;

let savedChangesChecked = false;

function getPageStorageKey() {
    return `devstyle:page:${location.origin}${location.pathname}`;
}

// Called after every change, undo, redo and reset.
function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveChanges, SAVE_DELAY_MS);
}

async function saveChanges() {
    const elements = getChangedElements();

    const entries = elements.map((element) => ({
        selector: getUniqueSelector(element),
        label: getElementLabel(element),
        styles: Object.fromEntries(
            getChangedProperties(element).map(({ prop, value, priority }) => [
                prop,
                { value, priority },
            ]),
        ),
        // { hover: { prop: { value, priority } } }
        states: getChangedStateProperties(element).reduce(
            (states, { state, prop, value, priority }) => {
                (states[state] ||= {})[prop] = { value, priority };
                return states;
            },
            {},
        ),
    }));

    const key = getPageStorageKey();

    // Text/HTML edits, removed elements and page CSS.
    const dom = serializeDomEdits();

    try {
        if (entries.length || dom.html.length || dom.removed.length || hasPageCSS()) {
            await chrome.storage.local.set({
                [key]: {
                    savedAt: Date.now(),
                    title: document.title,
                    entries,
                    html: dom.html,
                    removed: dom.removed,
                    pageCSS: hasPageCSS() ? pageCSS : "",
                },
            });
        } else {
            await chrome.storage.local.remove(key);
        }
    } catch (error) {
        console.warn("DevStyle could not save changes:", error);
    }
}

async function loadSavedChanges() {
    try {
        const key = getPageStorageKey();
        const stored = await chrome.storage.local.get(key);
        return stored[key] || null;
    } catch {
        return null;
    }
}

async function clearSavedChanges() {
    try {
        await chrome.storage.local.remove(getPageStorageKey());
    } catch {
        // Nothing to clear.
    }
}

// Applies saved entries as one undo step.
// Returns { applied, missing } counts (properties / elements).
function reapplySavedChanges(saved) {
    const list = [];
    let missing = 0;

    for (const entry of saved.entries) {
        let element = null;

        try {
            element = document.querySelector(entry.selector);
        } catch {
            element = null;
        }

        if (!element) {
            missing++;
            continue;
        }

        for (const [prop, value] of Object.entries(entry.styles)) {
            list.push({ element, prop, value });
        }

        for (const [state, props] of Object.entries(entry.states || {})) {
            if (!EDIT_STATES.includes(state)) continue;

            for (const [prop, value] of Object.entries(props)) {
                list.push({ element, prop, state, value });
            }
        }
    }

    let applied = applyInlineValues(list, { rememberOriginals: true });

    // Content edits first need the elements found by their original
    // selectors, so they go after styles (which don't change those).
    const dom = reapplyDomEdits(saved);
    applied += dom.applied;
    missing += dom.missing;

    if (saved.pageCSS) {
        changePageCSS(saved.pageCSS);
        applied++;
    }

    loadFontsForValues(
        list.filter(({ prop }) => prop === "font-family").map(({ value }) => value.value),
    );

    updateChangeUI();

    return { applied, missing };
}

// =====================================================
// RE-APPLY BANNER
// Shown once per page load, when DevStyle starts and
// there are saved changes but nothing edited yet.
// =====================================================

async function offerSavedChanges() {
    if (savedChangesChecked) {
        return;
    }

    savedChangesChecked = true;

    if (getChangedElements().length) {
        return;
    }

    const saved = await loadSavedChanges();

    if (!saved || (!saved.entries?.length && !countSavedDomEdits(saved) && !saved.pageCSS)) {
        return;
    }

    saved.entries ||= [];

    const count =
        (saved.pageCSS ? 1 : 0) +
        countSavedDomEdits(saved) +
        saved.entries.reduce(
            (total, entry) =>
                total +
                Object.keys(entry.styles).length +
                Object.values(entry.states || {}).reduce(
                    (n, props) => n + Object.keys(props).length,
                    0,
                ),
            0,
        );

    showSavedBanner(saved, count);
}

function showSavedBanner(saved, count) {
    uiById("devstyle-saved-banner")?.remove();

    const banner = document.createElement("div");

    banner.id = "devstyle-saved-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Saved DevStyle changes");

    const when = new Date(saved.savedAt).toLocaleString();

    banner.innerHTML = `
        <div class="devstyle-saved-text">
            <strong>${count} saved change${count === 1 ? "" : "s"} on this page</strong>
            <span>${escapeHTML(when)}</span>
        </div>
        <div class="devstyle-saved-actions">
            <button type="button" data-saved-action="apply" class="is-primary">Re-apply</button>
            <button type="button" data-saved-action="dismiss">Not now</button>
            <button type="button" data-saved-action="clear" class="is-danger">Delete</button>
        </div>
    `;

    mountUI(banner);

    banner.addEventListener("click", async (event) => {
        const action = event.target.closest("[data-saved-action]")?.dataset.savedAction;

        if (!action) {
            return;
        }

        banner.remove();

        if (action === "apply") {
            const { applied, missing } = reapplySavedChanges(saved);

            showToast(
                missing
                    ? `Re-applied ${applied} changes · ${missing} element${missing === 1 ? "" : "s"} not found on this page`
                    : `Re-applied ${applied} change${applied === 1 ? "" : "s"}`,
            );
        }

        if (action === "clear") {
            await clearSavedChanges();
            showToast("Saved changes deleted");
        }
    });
}

function showToast(message) {
    uiById("devstyle-toast")?.remove();

    const toast = document.createElement("div");

    toast.id = "devstyle-toast";
    toast.setAttribute("role", "status");
    toast.textContent = message;

    mountUI(toast);

    // Also mirror it in the panel status line, if open.
    setStatus(message, 3000);

    setTimeout(() => toast.remove(), 3000);
}
