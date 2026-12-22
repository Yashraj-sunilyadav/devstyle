
function activateSelectMode() {
    // Clean up any existing modes first
    if (movingElement) {
        stopElementMove();
    }

    if (inspecting) {
        stopInspector();
    }

    // Force inspect mode ON
    inspecting = true;

    createHighlight();

    document.addEventListener("mousemove", handleMouseMove, true);

    document.addEventListener("click", handleElementClick, true);
}
// =====================================================
// DEVSTYLE KEYBOARD SHORTCUTS
//
// M = Move selected element
// H = Select another element
// ESC = Cancel current mode
// =====================================================

document.addEventListener(
    "keydown",
    (event) => {
        const tag = event.target?.tagName?.toLowerCase();

        const isTyping =
            tag === "input" ||
            tag === "textarea" ||
            tag === "select" ||
            event.target?.isContentEditable;

        // -----------------------------------------
        // DO NOT TRIGGER SHORTCUTS WHILE TYPING
        // -----------------------------------------

        if (isTyping) {
            return;
        }

        // =========================================
        // H = SELECT ANOTHER ELEMENT
        // =========================================

        if (event.key.toLowerCase() === "h" && panel) {
            event.preventDefault();

            // -------------------------------------
            // 1. CLOSE LAYOUT INSPECTOR
            // -------------------------------------

            if (typeof stopUniversalLayoutInspector === "function") {
                stopUniversalLayoutInspector();
            }

            if (typeof clearLayoutHighlight === "function") {
                clearLayoutHighlight();
            }

            // -------------------------------------
            // 2. STOP MOVE MODE
            // -------------------------------------

            if (movingElement) {
                stopElementMove();
            }

            // -------------------------------------
            // 3. STOP RESIZE MODE
            // -------------------------------------

            if (typeof resizingElement !== "undefined" && resizingElement) {
                if (typeof stopElementResize === "function") {
                    stopElementResize();
                }
            }

            // -------------------------------------
            // 4. STOP CURRENT INSPECTOR
            // -------------------------------------

            if (inspecting) {
                stopInspector();
            }

            // -------------------------------------
            // 5. START NORMAL INSPECT MODE
            // -------------------------------------

            startInspector();

            return;
        }

        // =========================================
        // M = MOVE CURRENTLY SELECTED ELEMENT
        // =========================================

        if (event.key.toLowerCase() === "m" && panel && selectedElement) {
            event.preventDefault();

            // -------------------------------------
            // 1. CLOSE LAYOUT INSPECTOR
            // -------------------------------------

            if (typeof stopUniversalLayoutInspector === "function") {
                stopUniversalLayoutInspector();
            }

            if (typeof clearLayoutHighlight === "function") {
                clearLayoutHighlight();
            }

            // -------------------------------------
            // 2. STOP NORMAL INSPECTOR
            // -------------------------------------

            if (inspecting) {
                stopInspector();
            }

            // -------------------------------------
            // 3. STOP RESIZE MODE
            // -------------------------------------

            if (typeof resizingElement !== "undefined" && resizingElement) {
                if (typeof stopElementResize === "function") {
                    stopElementResize();
                }
            }

            // -------------------------------------
            // 4. USE EXISTING MOVE BUTTON
            // -------------------------------------

            const moveButton = document.getElementById("devstyle-move-button");

            if (moveButton) {
                moveButton.click();
            }

            return;
        }

        // =========================================
        // ESC = CANCEL ACTIVE MODE
        // =========================================

        if (event.key === "Escape") {
            // -------------------------------------
            // LAYOUT INSPECTOR
            // -------------------------------------

            if (typeof layoutInspectorActive !== "undefined" && layoutInspectorActive) {
                event.preventDefault();

                stopUniversalLayoutInspector();

                clearLayoutHighlight();

                const layoutButton = document.getElementById("devstyle-layout-inspector-button");

                if (layoutButton) {
                    layoutButton.textContent = "Show";

                    layoutButton.classList.remove("is-active");
                }

                return;
            }

            // -------------------------------------
            // MOVE
            // -------------------------------------

            if (movingElement) {
                event.preventDefault();

                stopElementMove();

                return;
            }

            // -------------------------------------
            // RESIZE
            // -------------------------------------

            if (typeof resizingElement !== "undefined" && resizingElement) {
                event.preventDefault();

                if (typeof stopElementResize === "function") {
                    stopElementResize();
                }

                return;
            }

            // -------------------------------------
            // NORMAL INSPECTOR
            // -------------------------------------

            if (inspecting) {
                event.preventDefault();

                stopInspector();

                return;
            }
        }
    },
    true,
);
