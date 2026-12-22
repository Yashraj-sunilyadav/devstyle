// =====================================================
// DEVSTYLE KEYBOARD SHORTCUTS
//
// M = Move selected element
// H = Select another element
// ESC = Cancel current mode
// Ctrl/Cmd+Z = Undo, Ctrl/Cmd+Shift+Z or Ctrl+Y = Redo
// Alt + hover = Measure (see measure.js)
// =====================================================

document.addEventListener(
    "keydown",
    (event) => {
        // composedPath()[0] is the real target even when the
        // focused field is inside DevStyle's shadow root.
        const target = event.composedPath()[0] || event.target;

        const tag = target?.tagName?.toLowerCase();

        const isTyping =
            tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable;

        // -----------------------------------------
        // DO NOT TRIGGER SHORTCUTS WHILE TYPING
        // -----------------------------------------

        if (isTyping) {
            return;
        }

        const key = event.key.toLowerCase();

        const modifier = event.ctrlKey || event.metaKey;

        // -----------------------------------------
        // UNDO / REDO (only while DevStyle is open)
        // -----------------------------------------

        if (panel && modifier && !event.altKey && (key === "z" || key === "y")) {
            event.preventDefault();
            event.stopPropagation();

            if (key === "y" || event.shiftKey) {
                redoChange();
            } else {
                undoChange();
            }

            return;
        }

        // Single-letter shortcuts never fire with modifiers,
        // so the page's own Ctrl+H / Ctrl+M keep working.
        if (modifier || event.altKey) {
            return;
        }

        // =========================================
        // H = SELECT ANOTHER ELEMENT
        // =========================================

        if (key === "h" && panel) {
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

        if (key === "m" && panel && selectedElement) {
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

            const moveButton = uiById("devstyle-move-button");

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

                const layoutButton = uiById("devstyle-layout-inspector-button");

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
