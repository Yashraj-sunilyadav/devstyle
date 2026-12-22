// =====================================================
// PROPERTY INPUTS
// =====================================================
function setupPropertyInputs(element) {
    // -----------------------------------------
    // NUMBER INPUTS
    // Exclude Grid track inputs
    // -----------------------------------------

    panel.querySelectorAll('input[type="number"]:not([data-grid-track])').forEach((input) => {
        input.addEventListener("input", () => {
            const property = input.dataset.property;

            const value = input.value;

            if (["top", "right", "bottom", "left"].includes(property)) {
                const position = getComputedStyle(element).position;

                if (position === "static") {
                    element.style.position = "relative";
                }
            }

            if (property === "zIndex" || property === "opacity") {
                element.style[property] = value;
            } else {
                element.style[property] = `${value}px`;
            }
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

            element.style[property] = tracks.join(" ");
        });
    });

    // -----------------------------------------
    // TEXT INPUTS
    // -----------------------------------------

    panel.querySelectorAll('input[type="text"][data-property]').forEach((input) => {
        input.addEventListener("input", () => {
            const property = input.dataset.property;

            element.style[property] = input.value;
        });
    });

    // -----------------------------------------
    // SELECT
    // -----------------------------------------

    panel.querySelectorAll("select[data-property]").forEach((select) => {
        select.addEventListener("change", () => {
            const property = select.dataset.property;

            element.style[property] = select.value;
        });
    });

    // -----------------------------------------
    // COLORS
    // -----------------------------------------

    panel.querySelectorAll('input[type="color"]').forEach((colorInput) => {
        const property = colorInput.dataset.colorProperty;

        const textInput = panel.querySelector(`[data-color-text="${property}"]`);

        if (!textInput) {
            return;
        }

        colorInput.addEventListener("input", () => {
            const value = colorInput.value;

            element.style[property] = value;

            textInput.value = value;
        });

        textInput.addEventListener("input", () => {
            const value = textInput.value;

            if (/^#[0-9A-F]{6}$/i.test(value)) {
                element.style[property] = value;

                colorInput.value = value;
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

            element.style[property] = `${value}px`;
        });
    });

    // -----------------------------------------
    // MOVE ELEMENT
    // -----------------------------------------

    const moveButton = document.getElementById("devstyle-move-button");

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

    const layoutInspectorButton = document.getElementById("devstyle-layout-inspector-button");

    if (layoutInspectorButton) {
        layoutInspectorButton.addEventListener("click", () => {
            if (layoutInspectorActive) {
                stopUniversalLayoutInspector();

                layoutInspectorButton.textContent = "⊞ Show Layout";

                layoutInspectorButton.classList.remove("is-active");
            } else {
                startUniversalLayoutInspector(element);

                layoutInspectorButton.textContent = "× Hide Layout";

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
