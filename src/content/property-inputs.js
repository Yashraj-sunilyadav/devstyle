// =====================================================
// PROPERTY INPUTS
// =====================================================
function setupPropertyInputs(element) {
    // -----------------------------------------
    // NUMBER INPUTS
    // Exclude Grid track inputs
    // -----------------------------------------

    panel
        .querySelectorAll('input[type="number"][data-property]:not([data-grid-track])')
        .forEach((input) => {
            input.addEventListener("input", () => {
                const property = input.dataset.property;

                const value = input.value;

                const styles = {};

                // top/right/bottom/left do nothing on static elements.
                if (
                    ["top", "right", "bottom", "left"].includes(property) &&
                    getComputedStyle(element).position === "static"
                ) {
                    styles.position = "relative";
                }

                if (value === "") {
                    styles[property] = "";
                } else if (property === "zIndex" || property === "opacity") {
                    styles[property] = value;
                } else {
                    styles[property] = `${value}px`;
                }

                applyStyle(element, styles, `input:${property}`);
            });
        });

    // -----------------------------------------
    // GRID TRACK INPUTS
    // -----------------------------------------

    panel.querySelectorAll("input[data-grid-track]").forEach((input) => {
        input.addEventListener("input", () => {
            const trackType = input.dataset.gridTrack;

            const index = Number(input.dataset.gridIndex);

            const property = trackType === "column" ? "gridTemplateColumns" : "gridTemplateRows";

            let current = element.style[property];

            // If no inline value exists,
            // use the computed value.
            if (!current) {
                current = getComputedStyle(element)[property];
            }

            const tracks = parseGridTrackValues(current);

            // Make sure the index exists
            while (tracks.length <= index) {
                tracks.push("0px");
            }

            tracks[index] = `${input.value || 0}px`;

            applyStyle(element, { [property]: tracks.join(" ") }, `input:${property}`);
        });
    });

    // -----------------------------------------
    // TEXT INPUTS
    // -----------------------------------------

    panel.querySelectorAll('input[type="text"][data-property]').forEach((input) => {
        input.addEventListener("input", () => {
            const property = input.dataset.property;

            applyStyle(element, { [property]: input.value }, `input:${property}`);
        });
    });

    // -----------------------------------------
    // SELECT
    // -----------------------------------------

    panel.querySelectorAll("select[data-property]").forEach((select) => {
        select.addEventListener("change", () => {
            const property = select.dataset.property;

            applyStyle(element, { [property]: select.value });
        });
    });

    // -----------------------------------------
    // COLORS
    // -----------------------------------------

    panel.querySelectorAll('input[type="color"][data-color-property]').forEach((colorInput) => {
        const property = colorInput.dataset.colorProperty;

        const textInput = panel.querySelector(`[data-color-text="${property}"]`);

        if (!textInput) {
            return;
        }

        colorInput.addEventListener("input", () => {
            const value = colorInput.value;

            applyStyle(element, { [property]: value }, `input:${property}`);

            textInput.value = value;
        });

        // Accepts any CSS color: #hex, rgb(), hsl(), names, transparent.
        textInput.addEventListener("input", () => {
            const value = textInput.value.trim();
            const color = parseColor(value);

            textInput.classList.toggle("is-invalid", Boolean(value) && !color);

            if (color) {
                applyStyle(element, { [property]: value }, `input:${property}`);

                colorInput.value = colorToHex(color);
            }
        });
    });

    // -----------------------------------------
    // BOX MODEL INPUTS
    // -----------------------------------------

    panel.querySelectorAll("[data-box-property]").forEach((input) => {
        input.addEventListener("input", () => {
            const property = input.dataset.boxProperty;

            const value = input.value;

            applyStyle(
                element,
                { [property]: value === "" ? "" : `${value}px` },
                `input:${property}`,
            );
        });
    });

    // -----------------------------------------
    // MOVE ELEMENT
    // -----------------------------------------

    const moveButton = uiById("devstyle-move-button");

    if (moveButton) {
        moveButton.addEventListener("click", () => {
            if (movingElement) {
                stopElementMove();
            } else {
                startElementMove(element);
            }
        });
    }

    // -----------------------------------------
    // UNIVERSAL LAYOUT INSPECTOR
    // -----------------------------------------

    const layoutInspectorButton = uiById("devstyle-layout-inspector-button");

    if (layoutInspectorButton) {
        layoutInspectorButton.addEventListener("click", () => {
            if (layoutInspectorActive) {
                stopUniversalLayoutInspector();

                layoutInspectorButton.textContent = "Show";

                layoutInspectorButton.classList.remove("is-active");
            } else {
                startUniversalLayoutInspector(element);

                layoutInspectorButton.textContent = "Hide";

                layoutInspectorButton.classList.add("is-active");
            }
        });
    }

    // -----------------------------------------
    // LAYOUT TREE INTERACTION
    // -----------------------------------------

    const layoutTree = panel.querySelector("#devstyle-layout-tree");

    if (layoutTree) {
        layoutTree.querySelectorAll("[data-layout-target]").forEach((row) => {
            // -----------------------------
            // HOVER
            // -----------------------------

            row.addEventListener("mouseenter", () => {
                const node = row.closest("[data-layout-element]");

                const target = findLayoutElementFromTree(node, element);

                if (target) {
                    highlightLayoutElement(target);
                }
            });

            // -----------------------------
            // REMOVE HIGHLIGHT
            // -----------------------------

            row.addEventListener("mouseleave", () => {
                clearLayoutHighlight();
            });

            // -----------------------------
            // CLICK
            // -----------------------------

            row.addEventListener("click", () => {
                const node = row.closest("[data-layout-element]");

                const target = findLayoutElementFromTree(node, element);

                if (!target) {
                    return;
                }

                // Already selected
                if (target === element) {
                    return;
                }

                // Select the clicked
                // element using the
                // existing editor system.
                showEditor(target);
            });
        });
    }
}
