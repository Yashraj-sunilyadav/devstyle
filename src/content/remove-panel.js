// =====================================================
// REMOVE PANEL
//
// Also completely resets:
// - Layout Inspector
// - Layout hover highlight
// - Move mode
// - Resize mode
// - Inspect mode
// =====================================================

function removePanel() {
    if (textEditing) {
        finishTextEdit(true);
    }

    // =========================================
    // STOP UNIVERSAL LAYOUT INSPECTOR
    // =========================================

    if (typeof stopUniversalLayoutInspector === "function") {
        stopUniversalLayoutInspector();
    }

    // =========================================
    // CLEAR LAYOUT HIGHLIGHT
    // =========================================

    if (typeof clearLayoutHighlight === "function") {
        clearLayoutHighlight();
    }

    // =========================================
    // RESET LAYOUT BUTTON STATE
    // =========================================

    const layoutButton = uiById("devstyle-layout-inspector-button");

    if (layoutButton) {
        layoutButton.textContent = "Show";

        layoutButton.classList.remove("is-active");
    }

    // =========================================
    // STOP MOVE MODE
    // =========================================

    if (movingElement) {
        stopElementMove();
    }

    // =========================================
    // STOP RESIZE MODE
    // =========================================

    if (typeof resizingElement !== "undefined" && resizingElement) {
        if (typeof stopElementResize === "function") {
            stopElementResize();
        }
    }

    // =========================================
    // STOP NORMAL INSPECTOR
    // =========================================

    if (inspecting) {
        stopInspector();
    }

    // =========================================
    // IF THERE IS NO PANEL
    // =========================================

    if (!panel) {
        selectedElement = null;

        return;
    }

    // =========================================
    // STOP PANEL DRAGGING
    // =========================================

    stopDragging();

    // =========================================
    // REMOVE PANEL
    // =========================================

    panel._devstyleResizeObserver?.disconnect();

    // Stop showing the forced :hover look once the panel closes.
    // (showEditor puts it back when it re-renders.)
    clearForcedState();

    clearMeasure();

    panel.remove();

    panel = null;

    // =========================================
    // CLEAR SELECTED ELEMENT
    // =========================================

    selectedElement = null;
}
