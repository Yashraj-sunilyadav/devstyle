// =====================================================
// SHOW EDITOR
// =====================================================

function showEditor(element) {
    // =====================================================
    // SAVE CURRENT PANEL STATE
    // =====================================================

    let oldPanelState = null;

    if (panel) {
        const rect = panel.getBoundingClientRect();

        oldPanelState = {
            left: rect.left,

            top: rect.top,

            width: rect.width,

            height: rect.height,

            compact: panel.classList.contains("devstyle-compact"),
        };
    }

    // =====================================================
    // REMOVE OLD PANEL
    // =====================================================

    removePanel();

    // =====================================================
    // VERY IMPORTANT
    // restore the newly selected element
    // because removePanel() sets selectedElement = null
    // =====================================================

    selectedElement = element;

    // =====================================================
    // CREATE NEW PANEL
    // =====================================================

    panel = document.createElement("div");

    panel.id = "devstyle-panel";

    panel.innerHTML = `

        <header class="devstyle-header" id="devstyle-drag-handle">
            <div class="devstyle-brand" title="DevStyle">
                ${logoSVG(22)}
                <span class="devstyle-brand-name">DevStyle</span>
            </div>

            <div class="devstyle-selected-element" id="devstyle-selected-element">
                ${renderElementChip(element)}
            </div>

            <div class="devstyle-header-actions">
                <button id="devstyle-pick" class="devstyle-header-button" type="button"
                    title="Pick another element (H)" aria-label="Pick another element">${icon("pick")}</button>
                <button id="devstyle-theme" class="devstyle-header-button" type="button"
                    title="Theme" aria-label="Change theme">${icon(THEME_ICONS[themePreference])}</button>
                <button id="devstyle-minimize" class="devstyle-header-button" type="button"
                    title="Compact mode" aria-label="Compact mode">${icon("compact")}</button>
                <button id="devstyle-close" class="devstyle-header-button" type="button"
                    title="Close (Esc)" aria-label="Close DevStyle">${icon("close")}</button>
            </div>
        </header>


        ${renderStateBar()}

        ${renderElementTools()}

        <div
            class="devstyle-search-wrap"
            id="devstyle-search-wrap"
        >

            <span class="devstyle-search-icon">${icon("search", 14)}</span>


            <input
                id="devstyle-search-input"
                type="text"
                placeholder="Search CSS property..."
                autocomplete="off"
            >

        </div>


        <main
            id="devstyle-content"
            class="devstyle-content"
        >

            ${renderCategories(element)}

        </main>


        <footer class="devstyle-footer">

            <div class="devstyle-history-bar">
                <button id="devstyle-undo" class="devstyle-icon-button" title="Undo (Ctrl+Z)" aria-label="Undo" type="button">${icon("undo")}</button>
                <button id="devstyle-redo" class="devstyle-icon-button" title="Redo (Ctrl+Shift+Z)" aria-label="Redo" type="button">${icon("redo")}</button>
                <span id="devstyle-change-count" class="devstyle-change-count">No changes yet</span>
                <button id="devstyle-reset-element" class="devstyle-text-button" title="Undo every change on this element" type="button">${icon("reset", 14)}<span>Reset</span></button>
            </div>

            <div class="devstyle-export-formats" role="group" aria-label="Copy format">
                <button type="button" data-export-format="css">CSS</button>
                <button type="button" data-export-format="tailwind">Tailwind</button>
                <button type="button" data-export-format="react">React</button>
            </div>

            <div class="devstyle-copy-row">
                <button id="devstyle-copy" class="devstyle-copy" type="button" title="Copy this element's changes as a CSS rule">
                    Copy CSS
                </button>
                <button id="devstyle-copy-all" class="devstyle-copy-secondary" type="button" title="Copy every edited element as one stylesheet">
                    Copy all
                </button>
            </div>

            <div
                id="devstyle-status"
                class="devstyle-status"
            >
                Changes are applied instantly
            </div>

        </footer>

    `;

    // =====================================================
    // ADD NEW PANEL
    // =====================================================

    mountUI(panel);

    // =====================================================
    // RESTORE PANEL POSITION / SIZE
    // =====================================================

    if (oldPanelState) {
        panel.style.left = `${oldPanelState.left}px`;

        panel.style.top = `${oldPanelState.top}px`;

        panel.style.right = "auto";

        panel.style.width = `${oldPanelState.width}px`;

        panel.style.height = `${oldPanelState.height}px`;

        if (oldPanelState.compact) {
            panel.classList.add("devstyle-compact");
        }
    }

    // =====================================================
    // SETUP PANEL
    // =====================================================

    setupPanel(element);
}

// =====================================================
// ELEMENT NAME
// =====================================================

// Header chip: tag in the accent color, then #id and .classes.
function renderElementChip(element) {
    const tag = element.tagName.toLowerCase();
    const id = element.id ? `#${element.id}` : "";
    const classes = [...element.classList]
        .filter((name) => !name.startsWith("devstyle"))
        .slice(0, 3)
        .map((name) => `.${name}`)
        .join("");
    const full = `<${tag}>${id}${classes}`;

    return `<span class="devstyle-chip" title="${escapeAttribute(full)}"><span class="devstyle-chip-tag">${escapeHTML(tag)}</span><span class="devstyle-chip-meta">${escapeHTML(id + classes)}</span></span>`;
}

function getElementName(element) {
    let name = `<${element.tagName.toLowerCase()}>`;

    if (element.id) {
        name += ` #${element.id}`;
    }

    if (typeof element.className === "string" && element.className.trim()) {
        const classes = element.className.trim().split(/\s+/).slice(0, 3);

        name += ` .${classes.join(".")}`;
    }

    return escapeHTML(name);
}
