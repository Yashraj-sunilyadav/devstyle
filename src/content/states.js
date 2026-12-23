// =====================================================
// STATE STYLES (:hover / :focus / :active)
//
// Inline styles can't target states, so state edits are kept
// here and written to one constructable stylesheet adopted by
// the page (allowed even under a strict CSP). Each edited
// element gets a data-devstyle-id; its rules look like:
//
//   [data-devstyle-id="3"]:hover,
//   [data-devstyle-id="3"][data-devstyle-force="hover"] { ... }
//
// The second selector lets the panel show the hover look while
// you edit it, without the mouse being over the element.
// Note: only DevStyle's own state edits are previewed this way;
// the site's own :hover rules still need a real hover.
// =====================================================

const EDIT_STATES = ["hover", "focus", "active"];

// element -> Map(state -> Map(prop -> { value, priority }))
const stateStyles = new Map();

const stateElementIds = new WeakMap();

let nextStateElementId = 1;

let stateSheet = null;

// null = normal (inline) styles; otherwise "hover" / "focus" / "active".
let editingState = null;

let forcedStateElement = null;

// The element the state was chosen for; picking another element
// goes back to normal.
let editingStateElement = null;

function readState(element, state, prop) {
    const style = stateStyles.get(element)?.get(state)?.get(prop);

    return style ? { ...style } : { value: "", priority: "" };
}

function writeState(element, state, prop, { value, priority }) {
    if (!stateStyles.has(element)) {
        stateStyles.set(element, new Map());
    }

    const states = stateStyles.get(element);

    if (!states.has(state)) {
        states.set(state, new Map());
    }

    if (value) {
        states.get(state).set(prop, { value, priority: priority || "" });
    } else {
        states.get(state).delete(prop);
    }

    renderStateSheet();
}

// Only values the browser understands are stored, like inline styles.
function isValidStateValue(prop, value) {
    return value === "" || CSS.supports(prop, value);
}

function getStateElementId(element) {
    if (!stateElementIds.has(element)) {
        stateElementIds.set(element, String(nextStateElementId++));
    }

    return stateElementIds.get(element);
}

function renderStateSheet() {
    const rules = [];

    for (const [element, states] of stateStyles) {
        const hasRules = [...states.values()].some((props) => props.size);

        if (!hasRules || !element.isConnected) {
            if (!hasRules) element.removeAttribute("data-devstyle-id");
            continue;
        }

        const id = getStateElementId(element);

        element.setAttribute("data-devstyle-id", id);

        for (const [state, props] of states) {
            if (!props.size) continue;

            const base = `[data-devstyle-id="${id}"]`;

            // !important so the edit wins over the element's own
            // inline styles and the site's state rules.
            const declarations = [...props]
                .map(([prop, { value }]) => `${prop}: ${value} !important;`)
                .join(" ");

            rules.push(
                `${base}:${state}, ${base}[data-devstyle-force="${state}"] { ${declarations} }`,
            );
        }
    }

    if (!stateSheet) {
        stateSheet = new CSSStyleSheet();
    }

    stateSheet.replaceSync(rules.join("\n"));

    if (!document.adoptedStyleSheets.includes(stateSheet)) {
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, stateSheet];
    }
}

// [{ state, prop, value, priority }] for an element's state edits.
function getChangedStateProperties(element) {
    const states = stateStyles.get(element);

    if (!states || !element.isConnected) {
        return [];
    }

    const result = [];

    for (const state of EDIT_STATES) {
        for (const [prop, style] of states.get(state) || []) {
            result.push({ state, prop, ...style });
        }
    }

    return result;
}

// =====================================================
// EDITING STATE + PREVIEW
// =====================================================

function forceState(element, state) {
    if (forcedStateElement && forcedStateElement !== element) {
        forcedStateElement.removeAttribute("data-devstyle-force");
    }

    forcedStateElement = state ? element : null;

    if (!element) {
        return;
    }

    if (state) {
        element.setAttribute("data-devstyle-force", state);
    } else {
        element.removeAttribute("data-devstyle-force");
    }
}

function clearForcedState() {
    forcedStateElement?.removeAttribute("data-devstyle-force");
    forcedStateElement = null;
}

function setEditingState(state) {
    editingState = EDIT_STATES.includes(state) ? state : null;
    editingStateElement = editingState ? selectedElement : null;

    forceState(selectedElement, editingState);

    // Re-render so every control shows the values for this state.
    refreshEditor();

    setStatus(editingState ? `Editing :${editingState} styles` : "Editing normal styles");
}

const STATE_HINTS = {
    normal: "How it looks normally",
    hover: "Mouse over it",
    focus: "Selected with keyboard or click",
    active: "While pressed",
};

// A small "Normal ▾" picker next to the element name.
function renderStateBar() {
    const buttons = [null, ...EDIT_STATES]
        .map((state) => {
            const key = state || "normal";
            const label = state ? `:${state}` : "Normal";
            return `<button type="button" role="menuitemradio" data-edit-state="${key}">
                <span class="devstyle-state-check">${icon("check", 13)}</span>
                <span class="devstyle-state-label"><b>${label}</b><small>${STATE_HINTS[key]}</small></span>
                <span class="devstyle-state-dot" aria-hidden="true"></span>
            </button>`;
        })
        .join("");

    return `
        <div class="devstyle-state-picker">
            <button type="button" class="devstyle-state-pill" id="devstyle-state-toggle"
                aria-haspopup="menu" aria-expanded="false" title="Which state to edit">
                <span id="devstyle-state-current">Normal</span>${icon("chevron", 12)}
            </button>
            <div class="devstyle-menu devstyle-state-menu" id="devstyle-state-bar" role="menu" hidden>
                ${buttons}
            </div>
        </div>
    `;
}

function setupStateBar(element) {
    // A new element starts in the normal state.
    if (editingState && editingStateElement !== element) {
        editingState = null;
        editingStateElement = null;
    }

    forceState(element, editingState);

    panel.querySelectorAll("[data-edit-state]").forEach((button) => {
        button.addEventListener("click", () => {
            const state = button.dataset.editState === "normal" ? null : button.dataset.editState;

            if (state !== editingState) {
                setEditingState(state);
            }
        });
    });

    updateStateBar(element);
}

function updateStateBar(element) {
    const states = new Set(getChangedStateProperties(element).map((change) => change.state));

    panel?.querySelectorAll("[data-edit-state]").forEach((button) => {
        const state = button.dataset.editState === "normal" ? null : button.dataset.editState;
        const active = state === editingState;

        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
        button.classList.toggle(
            "has-changes",
            state ? states.has(state) : getChangedProperties(element).length > 0,
        );
    });

    panel?.classList.toggle("devstyle-editing-state", Boolean(editingState));

    const current = uiById("devstyle-state-current");

    if (current) {
        current.textContent = editingState ? `:${editingState}` : "Normal";
        current.parentElement.classList.toggle("is-state", Boolean(editingState));
        current.parentElement.classList.toggle("has-changes", states.size > 0);
    }

    const note = uiById("devstyle-state-note");

    if (note) {
        note.hidden = !editingState;
        note.textContent = editingState
            ? `Edits apply on :${editingState} only. Showing your :${editingState} edits; the site's own :${editingState} styles show when you really ${editingState === "hover" ? "hover" : editingState === "focus" ? "focus" : "press"} it.`
            : "";
    }
}

// Closing the panel (not a re-render) goes back to normal styles.
function resetEditingState() {
    editingState = null;
    editingStateElement = null;
    clearForcedState();
}
