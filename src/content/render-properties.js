// =====================================================
// RENDER PROPERTY
// =====================================================

// =====================================================
// RENDER CATEGORIES
// ALL CLOSED INITIALLY
// =====================================================

function renderCategories(element) {
    let html = renderChangesCategory();

    html += categories
        .map((category) => {
            return `

                <section
                    class="devstyle-category"
                    data-category="${category.id}"
                >

                    <button
                        class="devstyle-category-header"
                        data-category-toggle="${category.id}"
                        type="button"
                    >

                        <span class="devstyle-category-left">

                            <span class="devstyle-category-icon">
                                ${category.icon}
                            </span>

                            <span>
                                ${category.name}
                            </span>

                        </span>


                        <span class="devstyle-arrow">
                            ⌄
                        </span>

                    </button>


                    <div
                        class="devstyle-category-content"
                        data-category-content="${category.id}"
                    >

                        ${category.properties
                            .map((property) => renderProperty(element, property))
                            .join("")}

                    </div>

                </section>

            `;
        })
        .join("");

    // =====================================================
    // FLEXBOX
    // Only show when selected element is a flex container
    // =====================================================

    html += renderFlexCategory(element);

    // =================================================
    // GRID
    // Only show when selected element is a grid container
    // =================================================

    html += renderGridCategory(element);

    html += renderUniversalLayoutCategory(element);

    return html;
}
// =====================================================
// RENDER PROPERTY
// =====================================================

function renderProperty(element, property) {
    const styles = getComputedStyle(element);

    const value = styles[property.property];

    const searchText = property.label.toLowerCase();

    // =========================================
    // NUMBER
    // =========================================

    if (property.type === "number") {
        const numericValue = parseFloat(value);

        return `
            <div
                class="devstyle-field"
                data-property-name="${searchText}"
            >

                <label>
                    ${property.label}
                </label>

                <div class="devstyle-input-row">

                    <input
                        type="number"
                        value="${Number.isNaN(numericValue) ? 0 : numericValue}"
                        data-property="${property.property}"
                    >

                    <span class="devstyle-unit">
                        ${property.unit}
                    </span>

                </div>

            </div>
        `;
    }

    // =========================================
    // TEXT
    // =========================================

    if (property.type === "text") {
        return `
            <div
                class="devstyle-field"
                data-property-name="${searchText}"
            >

                <label>
                    ${property.label}
                </label>

                <input
                    type="text"
                    value="${escapeAttribute(value)}"
                    data-property="${property.property}"
                >

            </div>
        `;
    }

    // =========================================
    // COLOR
    // =========================================

    if (property.type === "color") {
        const hex = rgbToHex(value);

        return `
            <div
                class="devstyle-field"
                data-property-name="${searchText}"
            >

                <label>
                    ${property.label}
                </label>

                <div class="devstyle-input-row">

                    <input
                        type="color"
                        value="${hex}"
                        data-color-property="${property.property}"
                    >

                    <input
                        type="text"
                        value="${hex}"
                        data-color-text="${property.property}"
                    >

                </div>

            </div>
        `;
    }

    // =========================================
    // FONT
    // =========================================

    if (property.type === "font") {
        const fonts = [
            "Arial",
            "Inter",
            "Roboto",
            "Poppins",
            "Verdana",
            "Helvetica",
            "Georgia",
            "Times New Roman",
            "Courier New",
            "sans-serif",
            "serif",
            "monospace",
        ];

        const currentFont = value.split(",")[0].replace(/"/g, "").trim();

        return `
            <div
                class="devstyle-field"
                data-property-name="${searchText}"
            >

                <label>
                    ${property.label}
                </label>

                <select
                    data-property="${property.property}"
                >

                    ${fonts
                        .map(
                            (font) => `
                            <option
                                value="${font}"
                                ${
                                    currentFont.toLowerCase() === font.toLowerCase()
                                        ? "selected"
                                        : ""
                                }
                            >
                                ${font}
                            </option>
                        `,
                        )
                        .join("")}

                </select>

            </div>
        `;
    }

    // =========================================
    // SELECT
    // =========================================

    if (property.type === "select") {
        return `
            <div
                class="devstyle-field"
                data-property-name="${searchText}"
            >

                <label>
                    ${property.label}
                </label>

                <select
                    data-property="${property.property}"
                >

                    ${property.options
                        .map((option, index) => {
                            const label = property.optionLabels
                                ? property.optionLabels[index]
                                : option;

                            return `
                                <option
                                    value="${option}"
                                    ${value === option ? "selected" : ""}
                                >
                                    ${label}
                                </option>
                            `;
                        })
                        .join("")}

                </select>

            </div>
        `;
    }

    // =========================================
    // BOX MODEL
    // =========================================

    if (property.type === "boxModel") {
        const styles = getComputedStyle(element);

        return createBoxModelEditor(element, styles);
    }

    return "";
}
