// =====================================================
// PANEL SETUP
// =====================================================

function setupPanel(element) {
    setupCategoryToggles();
    setupResponsiveStickyCategory();
    setupPropertyInputs(element);

    setupSearch();

    setupDragging();

    setupMinimize();

    uiById("devstyle-pick").addEventListener("click", pickAnotherElement);

    uiById("devstyle-theme").addEventListener("click", cycleTheme);

    uiById("devstyle-close").addEventListener("click", () => {
        resetEditingState();
        removePanel();
    });

    uiById("devstyle-copy").addEventListener("click", () => {
        copyChangedCSS(element);
    });

    uiById("devstyle-copy-all").addEventListener("click", copyAllChangedCSS);

    setupStateBar(element);

    setupHistoryControls(element);

    setupExportFormat();

    setupColorTools(element);

    setupFontPicker(element);

    setupShadowEditor(element);

    setupNumberScrubbing();

    setupElementTools(element);

    setupCodeSection(element);

    const resizeButton = uiById("devstyle-resize-button");

    if (resizeButton) {
        resizeButton.addEventListener("click", () => {
            if (resizingElement) {
                stopElementResize();
            } else {
                startElementResize(element);
            }
        });
    }
}

// =====================================================
// CATEGORY TOGGLES
// MULTIPLE CAN REMAIN OPEN
// =====================================================
function setupCategoryToggles() {
    const headers = panel.querySelectorAll("[data-category-toggle]");

    headers.forEach((header) => {
        header.addEventListener("click", () => {
            const categoryId = header.dataset.categoryToggle;

            const category = panel.querySelector(`[data-category="${categoryId}"]`);

            if (!category) {
                return;
            }

            const content = category.querySelector("[data-category-content]");

            const isOpen = category.classList.contains("is-open");

            if (isOpen) {
                category.classList.remove("is-open");

                content.style.display = "none";
            } else {
                category.classList.add("is-open");

                content.style.display = "grid";

                /*
                 * Put the newly opened category
                 * at the top of the scroll area.
                 */

                setTimeout(() => {
                    category.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                    });
                }, 50);
            }
        });
    });
}
