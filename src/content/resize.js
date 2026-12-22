// =====================================================
// RESIZE STATE
// =====================================================

// =====================================================
// START RESIZE
// =====================================================

function startElementResize(element) {
    if (!element || element === document.body || element === document.documentElement) {
        return;
    }

    if (movingElement) {
        stopElementMove();
    }

    if (resizingElement) {
        return;
    }

    resizingElement = true;

    createResizeOverlay(element);

    const button = document.getElementById("devstyle-resize-button");

    if (button) {
        button.textContent = "↗ Resizing...";

        button.classList.add("is-resizing");
    }
}

// =====================================================
// CREATE RESIZE OVERLAY
// =====================================================

function createResizeOverlay(element) {
    removeResizeOverlay();

    resizeOverlay = document.createElement("div");

    resizeOverlay.id = "devstyle-resize-overlay";

    document.documentElement.appendChild(resizeOverlay);

    updateResizeOverlay(element);

    const directions = ["nw", "ne", "sw", "se"];

    directions.forEach((direction) => {
        const handle = document.createElement("div");

        handle.className = `devstyle-resize-handle handle-${direction}`;

        handle.dataset.direction = direction;

        handle.addEventListener("pointerdown", startResizeDrag);

        resizeOverlay.appendChild(handle);
    });
}

// =====================================================
// UPDATE RESIZE OVERLAY
// =====================================================

function updateResizeOverlay(element) {
    if (!resizeOverlay) {
        return;
    }

    const rect = element.getBoundingClientRect();

    resizeOverlay.style.left = `${rect.left}px`;

    resizeOverlay.style.top = `${rect.top}px`;

    resizeOverlay.style.width = `${rect.width}px`;

    resizeOverlay.style.height = `${rect.height}px`;
}

// =====================================================
// START RESIZE DRAG
// =====================================================

function startResizeDrag(event) {
    if (!resizingElement || !selectedElement) {
        return;
    }

    event.preventDefault();

    event.stopPropagation();

    // Computed width/height already respect box-sizing, so
    // using them avoids a jump on content-box elements
    // (the border-box rect would add padding and border).
    const styles = getComputedStyle(selectedElement);

    resizeDragId++;

    resizeDirection = event.currentTarget.dataset.direction;

    resizeStartMouseX = event.clientX;

    resizeStartMouseY = event.clientY;

    resizeStartWidth = parseFloat(styles.width) || selectedElement.offsetWidth;

    resizeStartHeight = parseFloat(styles.height) || selectedElement.offsetHeight;

    resizePointerId = event.pointerId;

    try {
        event.currentTarget.setPointerCapture(event.pointerId);
    } catch (error) {
        console.warn("Resize pointer capture unavailable:", error);
    }

    event.currentTarget.addEventListener("pointermove", handleResizeDrag);

    event.currentTarget.addEventListener("pointerup", finishResizeDrag);

    event.currentTarget.addEventListener("pointercancel", finishResizeDrag);

    document.body.style.userSelect = "none";
}

// =====================================================
// HANDLE RESIZE DRAG
// =====================================================

function handleResizeDrag(event) {
    if (!resizingElement || !selectedElement || event.pointerId !== resizePointerId) {
        return;
    }

    event.preventDefault();

    const deltaX = event.clientX - resizeStartMouseX;

    const deltaY = event.clientY - resizeStartMouseY;

    let newWidth = resizeStartWidth;

    let newHeight = resizeStartHeight;

    // Right-side movement

    if (resizeDirection === "se" || resizeDirection === "ne") {
        newWidth = resizeStartWidth + deltaX;
    }

    // Left-side movement

    if (resizeDirection === "sw" || resizeDirection === "nw") {
        newWidth = resizeStartWidth - deltaX;
    }

    // Bottom-side movement

    if (resizeDirection === "se" || resizeDirection === "sw") {
        newHeight = resizeStartHeight + deltaY;
    }

    // Top-side movement

    if (resizeDirection === "ne" || resizeDirection === "nw") {
        newHeight = resizeStartHeight - deltaY;
    }

    // Minimum size

    newWidth = Math.max(20, newWidth);

    newHeight = Math.max(20, newHeight);

    // Apply

    applyStyle(
        selectedElement,
        {
            width: `${Math.round(newWidth)}px`,
            height: `${Math.round(newHeight)}px`,
        },
        `resize:${resizeDragId}`,
    );

    updateResizeOverlay(selectedElement);
}

// =====================================================
// FINISH RESIZE
// =====================================================

function finishResizeDrag(event) {
    if (event.pointerId !== resizePointerId) {
        return;
    }

    event.preventDefault();

    event.stopPropagation();

    const handle = event.currentTarget;

    try {
        handle.releasePointerCapture(event.pointerId);
    } catch (error) {
        // Already released.
    }

    handle.removeEventListener("pointermove", handleResizeDrag);

    handle.removeEventListener("pointerup", finishResizeDrag);

    handle.removeEventListener("pointercancel", finishResizeDrag);

    resizePointerId = null;

    document.body.style.userSelect = "";

    stopElementResize();
}

// =====================================================
// STOP RESIZE
// =====================================================

function stopElementResize() {
    resizingElement = false;

    resizePointerId = null;

    resizeDirection = null;

    document.body.style.userSelect = "";

    removeResizeOverlay();

    const button = document.getElementById("devstyle-resize-button");

    if (button) {
        button.textContent = "↗ Resize Element";

        button.classList.remove("is-resizing");
    }
}

// =====================================================
// REMOVE RESIZE OVERLAY
// =====================================================

function removeResizeOverlay() {
    if (!resizeOverlay) {
        return;
    }

    resizeOverlay.remove();

    resizeOverlay = null;
}
