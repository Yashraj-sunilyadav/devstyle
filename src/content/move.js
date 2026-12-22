// =====================================================
// MOVE STATE
// =====================================================

let movingElement = false;

let moveOverlay = null;

let movePointerId = null;

let moveStartMouseX = 0;

let moveStartMouseY = 0;

let moveStartLeft = 0;

let moveStartTop = 0;
// =====================================================
// RESIZE STATE
// =====================================================

let resizingElement = false;

let resizeOverlay = null;

let resizePointerId = null;

let resizeDirection = null;

let resizeStartMouseX = 0;
let resizeStartMouseY = 0;

let resizeStartWidth = 0;
let resizeStartHeight = 0;

let resizeStartLeft = 0;
let resizeStartTop = 0;
// =====================================================
// START MOVE MODE
// =====================================================

function startElementMove(element) {
    if (movingElement) {
        return;
    }

    // Root elements should not be moved.
    if (element === document.body || element === document.documentElement) {
        return;
    }

    movingElement = true;

    const styles = getComputedStyle(element);

    // Static elements cannot respond to
    // top / left, so use relative positioning.
    if (styles.position === "static") {
        element.style.position = "relative";

        moveStartLeft = 0;

        moveStartTop = 0;
    } else {
        moveStartLeft = parseFloat(styles.left) || 0;

        moveStartTop = parseFloat(styles.top) || 0;
    }

    createMoveOverlay(element);

    const button = document.getElementById("devstyle-move-button");

    if (button) {
        button.textContent = "Drag the highlighted element";

        button.classList.add("is-moving");
    }

    const status = document.getElementById("devstyle-move-status");

    if (status) {
        status.textContent = "Press and drag the highlighted area.";
    }
}

// =====================================================
// CREATE MOVE OVERLAY
// =====================================================

function createMoveOverlay(element) {
    removeMoveOverlay();

    moveOverlay = document.createElement("div");

    moveOverlay.id = "devstyle-move-overlay";

    // Very important:
    // allow the overlay to receive pointer events.
    moveOverlay.style.pointerEvents = "auto";

    moveOverlay.style.cursor = "move";

    document.documentElement.appendChild(moveOverlay);

    updateMoveOverlay(element);

    // Pointer Events are much more reliable
    // than the previous mouse implementation.
    moveOverlay.addEventListener("pointerdown", startPointerDrag);
}

// =====================================================
// POSITION OVERLAY
// =====================================================

function updateMoveOverlay(element) {
    if (!moveOverlay) {
        return;
    }

    const rect = element.getBoundingClientRect();

    moveOverlay.style.left = `${rect.left}px`;

    moveOverlay.style.top = `${rect.top}px`;

    moveOverlay.style.width = `${rect.width}px`;

    moveOverlay.style.height = `${rect.height}px`;
}

// =====================================================
// START POINTER DRAG
// =====================================================

function startPointerDrag(event) {
    if (!movingElement) {
        return;
    }

    event.preventDefault();
    event.stopPropagation();

    // ==========================================
    // GET CURRENT ELEMENT POSITION
    // EVERY DRAG STARTS FROM HERE
    // ==========================================

    const styles = getComputedStyle(selectedElement);

    moveStartLeft = parseFloat(styles.left) || 0;

    moveStartTop = parseFloat(styles.top) || 0;

    // ==========================================
    // GET MOUSE POSITION FOR THIS DRAG
    // ==========================================

    moveStartMouseX = event.clientX;

    moveStartMouseY = event.clientY;

    movePointerId = event.pointerId;

    // ==========================================
    // POINTER CAPTURE
    // ==========================================

    try {
        moveOverlay.setPointerCapture(event.pointerId);
    } catch (error) {
        console.warn("Pointer capture unavailable:", error);
    }

    // ==========================================
    // LISTEN FOR THIS DRAG
    // ==========================================

    moveOverlay.addEventListener("pointermove", handlePointerMove);

    moveOverlay.addEventListener("pointerup", finishPointerDrag);

    moveOverlay.addEventListener("pointercancel", finishPointerDrag);

    document.body.style.userSelect = "none";

    updateMoveStatus(moveStartLeft, moveStartTop);
}
// =====================================================
// HANDLE DRAG
// =====================================================

function handlePointerMove(event) {
    if (!movingElement || event.pointerId !== movePointerId || !selectedElement) {
        return;
    }

    event.preventDefault();

    const deltaX = event.clientX - moveStartMouseX;

    const deltaY = event.clientY - moveStartMouseY;

    const newLeft = moveStartLeft + deltaX;

    const newTop = moveStartTop + deltaY;

    selectedElement.style.left = `${Math.round(newLeft)}px`;

    selectedElement.style.top = `${Math.round(newTop)}px`;

    updateMoveOverlay(selectedElement);

    updateMoveStatus(newLeft, newTop);
}

// =====================================================
// UPDATE MOVE STATUS
// =====================================================

function updateMoveStatus(left, top) {
    const status = document.getElementById("devstyle-move-status");

    if (!status) {
        return;
    }

    status.textContent = `X: ${Math.round(left)}px   Y: ${Math.round(top)}px`;
}

// =====================================================
// FINISH POINTER DRAG
// =====================================================

function finishPointerDrag(event) {
    if (!movingElement || event.pointerId !== movePointerId) {
        return;
    }

    event.preventDefault();
    event.stopPropagation();

    // -----------------------------------------
    // RELEASE POINTER CAPTURE
    // -----------------------------------------

    if (moveOverlay) {
        try {
            moveOverlay.releasePointerCapture(event.pointerId);
        } catch (error) {
            // Pointer may already be released.
        }

        moveOverlay.removeEventListener("pointermove", handlePointerMove);

        moveOverlay.removeEventListener("pointerup", finishPointerDrag);

        moveOverlay.removeEventListener("pointercancel", finishPointerDrag);
    }

    // -----------------------------------------
    // GET FINAL POSITION
    // -----------------------------------------

    if (selectedElement) {
        const styles = getComputedStyle(selectedElement);

        const finalLeft = parseFloat(styles.left) || 0;

        const finalTop = parseFloat(styles.top) || 0;

        console.log("Final position:", finalLeft, finalTop);
    }

    // -----------------------------------------
    // EXIT MOVE MODE
    // IMPORTANT
    // This removes the blue overlay.
    // -----------------------------------------

    stopElementMove();
}

// =====================================================
// EXIT MOVE MODE
// =====================================================

function stopElementMove() {
    movingElement = false;

    movePointerId = null;

    document.body.style.userSelect = "";

    removeMoveOverlay();

    const button = document.getElementById("devstyle-move-button");

    if (button) {
        button.textContent = "↔ Move Element";

        button.classList.remove("is-moving");
    }
}

// =====================================================
// REMOVE OVERLAY
// =====================================================

function removeMoveOverlay() {
    if (!moveOverlay) {
        return;
    }

    moveOverlay.remove();

    moveOverlay = null;
}
