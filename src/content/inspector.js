// =====================================================
// MESSAGE LISTENER
// IMPORTANT: ONLY ONE LISTENER
// =====================================================

let exportFormatLoaded = false;

let highlightLabel = null;

chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "START_INSPECT") {
        if (!exportFormatLoaded) {
            exportFormatLoaded = true;
            loadExportFormat();
            loadThemePreference();
        }

        startInspector();

        // Once per page load: offer to re-apply saved changes.
        offerSavedChanges();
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

    // Label on the hovered element: tag, #id/.class and size.
    highlightLabel = document.createElement("div");
    highlightLabel.id = "devstyle-highlight-label";
    highlight.appendChild(highlightLabel);

    mountUI(highlight);

    showInspectBadge();
}

// Floating DevStyle badge while picking an element.
function showInspectBadge() {
    if (uiById("devstyle-inspect-badge")) {
        return;
    }

    const badge = document.createElement("div");

    badge.id = "devstyle-inspect-badge";
    badge.setAttribute("role", "status");
    badge.innerHTML = `
        ${logoSVG(22)}
        <span class="devstyle-inspect-name">DevStyle</span>
        <span class="devstyle-inspect-divider" aria-hidden="true"></span>
        <span class="devstyle-inspect-hint">Click an element to edit it</span>
        <kbd>Esc</kbd>
    `;

    mountUI(badge);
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

    if (isDevStyleUI(element)) {
        return;
    }

    const rect = element.getBoundingClientRect();

    highlight.style.left = `${rect.left}px`;

    highlight.style.top = `${rect.top}px`;

    highlight.style.width = `${rect.width}px`;

    highlight.style.height = `${rect.height}px`;

    if (highlightLabel) {
        highlightLabel.innerHTML = `${renderElementChip(element)}<span class="devstyle-highlight-size">${Math.round(rect.width)} × ${Math.round(rect.height)}</span>`;

        // Below the element when there's no room above it.
        highlightLabel.classList.toggle("is-below", rect.top < 30);
    }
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

    if (isDevStyleUI(element)) {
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
        highlightLabel = null;
    }

    uiById("devstyle-inspect-badge")?.remove();
}
