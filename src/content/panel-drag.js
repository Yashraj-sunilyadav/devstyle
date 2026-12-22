// =====================================================
// DRAG PANEL
// =====================================================

function setupDragging() {
    const handle = uiById("devstyle-drag-handle");

    if (!handle) {
        return;
    }

    handle.addEventListener("mousedown", startDragging);
}

function startDragging(event) {
    if (event.target.closest("button,input,select")) {
        return;
    }

    panelDragging = true;

    const rect = panel.getBoundingClientRect();

    dragStartX = event.clientX;

    dragStartY = event.clientY;

    panelStartLeft = rect.left;

    panelStartTop = rect.top;

    panel.style.left = `${rect.left}px`;

    panel.style.top = `${rect.top}px`;

    panel.style.right = "auto";

    setPageSelectable(false);

    document.addEventListener("mousemove", dragPanel);

    document.addEventListener("mouseup", stopDragging);
}

function dragPanel(event) {
    if (!panelDragging) {
        return;
    }

    const deltaX = event.clientX - dragStartX;

    const deltaY = event.clientY - dragStartY;

    let newLeft = panelStartLeft + deltaX;

    let newTop = panelStartTop + deltaY;

    const maxLeft = window.innerWidth - panel.offsetWidth;

    const maxTop = window.innerHeight - panel.offsetHeight;

    newLeft = Math.max(0, Math.min(newLeft, maxLeft));

    newTop = Math.max(0, Math.min(newTop, maxTop));

    panel.style.left = `${newLeft}px`;

    panel.style.top = `${newTop}px`;
}

function stopDragging() {
    panelDragging = false;

    setPageSelectable(true);

    document.removeEventListener("mousemove", dragPanel);

    document.removeEventListener("mouseup", stopDragging);
}

// =====================================================
// MINIMIZE / COMPACT MODE
// =====================================================

function setupMinimize() {
    const button = uiById("devstyle-minimize");

    const update = () => {
        const compact = panel.classList.contains("devstyle-compact");

        button.innerHTML = icon(compact ? "expand" : "compact");
        button.title = compact ? "Expand editor" : "Compact mode";
        button.setAttribute("aria-label", button.title);
    };

    button.addEventListener("click", () => {
        panel.classList.toggle("devstyle-compact");
        update();
    });

    update();
}
