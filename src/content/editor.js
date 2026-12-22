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

        <header
            class="devstyle-header"
            id="devstyle-drag-handle"
        >

            <div class="devstyle-header-main">

                <div class="devstyle-brand">
                    DevStyle
                </div>


                <div
                    class="devstyle-selected-element"
                    id="devstyle-selected-element"
                >
                    ${getElementName(element)}
                </div>

            </div>


            <div class="devstyle-header-actions">

                <button
                    id="devstyle-minimize"
                    class="devstyle-header-button"
                    title="Compact mode"
                >
                    −
                </button>


                <button
                    id="devstyle-close"
                    class="devstyle-header-button"
                    title="Close"
                >
                    ×
                </button>

            </div>

        </header>


        <div
            class="devstyle-search-wrap"
            id="devstyle-search-wrap"
        >

            <span class="devstyle-search-icon">
                ⌕
            </span>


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

            <button
                id="devstyle-copy"
                class="devstyle-copy"
            >
                Copy CSS
            </button>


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

    document.documentElement.appendChild(panel);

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
