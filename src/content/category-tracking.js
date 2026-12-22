function setupActiveCategoryTracking() {
    const content = document.getElementById("devstyle-content");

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

    const resizeObserver = new ResizeObserver(() => {
        const width = panel.getBoundingClientRect().width;

        // Large / normal panel
        if (width >= 340) {
            panel.classList.remove("devstyle-small-panel");

            panel.classList.remove("devstyle-medium-panel");
        }

        // Medium panel
        else if (width >= 290) {
            panel.classList.remove("devstyle-small-panel");

            panel.classList.add("devstyle-medium-panel");
        }

        // Small panel
        else {
            panel.classList.remove("devstyle-medium-panel");

            panel.classList.add("devstyle-small-panel");
        }
    });

    resizeObserver.observe(panel);

    // Store observer so it can be cleaned up
    panel._devstyleResizeObserver = resizeObserver;
}
