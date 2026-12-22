// =====================================================
// MESSAGE LISTENER
// IMPORTANT: ONLY ONE LISTENER
// =====================================================

chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "START_INSPECT") {
        startInspector();
    }
});

// =====================================================
// START INSPECTOR
// =====================================================

function startInspector() {
    if (inspecting) {
        stopInspector();

        return;
    }

    inspecting = true;

    createHighlight();

    document.addEventListener("mousemove", handleMouseMove, true);

    document.addEventListener("click", handleElementClick, true);
}

// =====================================================
// HIGHLIGHT
// =====================================================

function createHighlight() {
    if (highlight) {
        return;
    }

    highlight = document.createElement("div");

    highlight.id = "devstyle-highlight";

    document.documentElement.appendChild(highlight);
}

// =====================================================
// MOUSE MOVE
// =====================================================

function handleMouseMove(event) {
    if (!inspecting) {
        return;
    }

    const element = event.target;

    if (!(element instanceof Element)) {
        return;
    }

    if (element === highlight || panel?.contains(element)) {
        return;
    }

    const rect = element.getBoundingClientRect();

    highlight.style.left = `${rect.left}px`;

    highlight.style.top = `${rect.top}px`;

    highlight.style.width = `${rect.width}px`;

    highlight.style.height = `${rect.height}px`;
}

// =====================================================
// SELECT ELEMENT
// =====================================================

function handleElementClick(event) {
    if (!inspecting) {
        return;
    }

    const element = event.target;

    if (!(element instanceof Element)) {
        return;
    }

    if (element === highlight || panel?.contains(element)) {
        return;
    }

    event.preventDefault();

    event.stopPropagation();

    event.stopImmediatePropagation();

    selectedElement = element;

    stopInspector();

    showEditor(element);
}

// =====================================================
// STOP INSPECTOR
// =====================================================

function stopInspector() {
    inspecting = false;

    document.removeEventListener("mousemove", handleMouseMove, true);

    document.removeEventListener("click", handleElementClick, true);

    if (highlight) {
        highlight.remove();

        highlight = null;
    }
}
