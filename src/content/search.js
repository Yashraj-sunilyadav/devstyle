// =====================================================
// SEARCH
// =====================================================

function setupSearch() {
    const input = document.getElementById("devstyle-search-input");

    input.addEventListener("input", () => {
        const query = input.value.trim().toLowerCase();

        const categoryElements = panel.querySelectorAll(".devstyle-category");

        categoryElements.forEach((category) => {
            const categoryName =
                category.querySelector(".devstyle-category-left")?.textContent.toLowerCase() || "";

            const fields = category.querySelectorAll("[data-property-name]");

            let visibleCount = 0;

            fields.forEach((field) => {
                const propertyName = field.dataset.propertyName;

                const matches =
                    !query || categoryName.includes(query) || propertyName.includes(query);

                field.style.display = matches ? "block" : "none";

                if (matches) {
                    visibleCount++;
                }
            });

            const categoryMatches = !query || categoryName.includes(query);

            if (categoryMatches || visibleCount > 0) {
                category.style.display = "block";
            } else {
                category.style.display = "none";
            }

            // Open a matching category
            // when searching a property.

            if (query && visibleCount > 0 && !category.classList.contains("is-open")) {
                category.classList.add("is-open");

                const content = category.querySelector(".devstyle-category-content");

                const arrow = category.querySelector(".devstyle-arrow");

                content.style.display = "block";

                arrow.textContent = "⌃";
            }
        });
    });
}
