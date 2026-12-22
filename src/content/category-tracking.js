function setupActiveCategoryTracking() {
    const content = uiById("devstyle-content");

    if (!content) {
        return;
    }

    const openCategories = content.querySelectorAll(".devstyle-category.is-open");

    function updateActiveCategory() {
        let activeCategory = null;

        let closestDistance = Infinity;

        openCategories.forEach((category) => {
            const rect = category.getBoundingClientRect();

            const contentRect = content.getBoundingClientRect();

            const distance = Math.abs(rect.top - contentRect.top);

            if (rect.bottom > contentRect.top && distance < closestDistance) {
                closestDistance = distance;

                activeCategory = category;
            }
        });

        openCategories.forEach((category) => {
            category.classList.remove("active-sticky");
        });

        if (activeCategory) {
            activeCategory.classList.add("active-sticky");
        }
    }

    content.addEventListener("scroll", updateActiveCategory);

    updateActiveCategory();
}
function setupResponsiveStickyCategory() {
    if (!panel) {
        return;
    }

    // Keep a reference to this panel: the global `panel` changes
    // (or becomes null) when the panel is re-rendered or closed.
    const observedPanel = panel;

    const resizeObserver = new ResizeObserver(() => {
        if (!observedPanel.isConnected) {
            resizeObserver.disconnect();
            return;
        }

        const width = observedPanel.getBoundingClientRect().width;

        // Large / normal panel
        if (width >= 340) {
            observedPanel.classList.remove("devstyle-small-panel");

            observedPanel.classList.remove("devstyle-medium-panel");
        }

        // Medium panel
        else if (width >= 290) {
            observedPanel.classList.remove("devstyle-small-panel");

            observedPanel.classList.add("devstyle-medium-panel");
        }

        // Small panel
        else {
            observedPanel.classList.remove("devstyle-medium-panel");

            observedPanel.classList.add("devstyle-small-panel");
        }
    });

    resizeObserver.observe(panel);

    // Store observer so it can be cleaned up
    panel._devstyleResizeObserver = resizeObserver;
}
