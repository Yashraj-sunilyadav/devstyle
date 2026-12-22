// =====================================================
// MEASURE TOOL
//
// With an element selected, hold Alt and hover another
// element to see the distances between them (like Figma).
// Hover the selected element itself to see its padding
// and margin. Alt+click pins the measurement; Esc clears it.
// =====================================================

let measureOverlay = null;

let measureTarget = null;

let measurePinned = false;

let altHeld = false;

let lastPointer = null;

function canMeasure() {
    return Boolean(
        panel && selectedElement?.isConnected && !inspecting && !movingElement && !resizingElement,
    );
}

function isAltOnly(event) {
    return event.altKey && !event.ctrlKey && !event.metaKey;
}

// =====================================================
// GEOMETRY
// =====================================================

function formatPx(value) {
    const rounded = Math.round(value * 10) / 10;
    return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}`;
}

// Lines between two rects: { x1, y1, x2, y2, value }.
function getMeasureLines(a, b) {
    const lines = [];
    const add = (x1, y1, x2, y2, value) => {
        if (value > 0.4) lines.push({ x1, y1, x2, y2, value });
    };

    const separateX = b.left >= a.right || b.right <= a.left;
    const separateY = b.top >= a.bottom || b.bottom <= a.top;

    if (separateX && separateY) {
        // Diagonal: each gap is drawn where it meets the target
        // (its center lines), with dashed guides extending the
        // selected element's edges to the line.
        const ty = b.top + b.height / 2;
        const tx = b.left + b.width / 2;
        const edgeX = b.left >= a.right ? a.right : a.left;
        const edgeY = b.top >= a.bottom ? a.bottom : a.top;

        if (b.left >= a.right) add(a.right, ty, b.left, ty, b.left - a.right);
        else add(b.right, ty, a.left, ty, a.left - b.right);

        if (b.top >= a.bottom) add(tx, a.bottom, tx, b.top, b.top - a.bottom);
        else add(tx, b.bottom, tx, a.top, a.top - b.bottom);

        lines.push({ guide: true, x1: edgeX, y1: edgeY, x2: edgeX, y2: ty });
        lines.push({ guide: true, x1: edgeX, y1: edgeY, x2: tx, y2: edgeY });

        return lines;
    }

    if (separateX || separateY) {
        // Side by side or stacked: the gap between the nearest edges,
        // drawn in the band the two share.
        const overlapTop = Math.max(a.top, b.top);
        const overlapBottom = Math.min(a.bottom, b.bottom);
        const y = (overlapTop + overlapBottom) / 2;

        const overlapLeft = Math.max(a.left, b.left);
        const overlapRight = Math.min(a.right, b.right);
        const x = (overlapLeft + overlapRight) / 2;

        if (b.left >= a.right) add(a.right, y, b.left, y, b.left - a.right);
        if (b.right <= a.left) add(b.right, y, a.left, y, a.left - b.right);
        if (b.top >= a.bottom) add(x, a.bottom, x, b.top, b.top - a.bottom);
        if (b.bottom <= a.top) add(x, b.bottom, x, a.top, a.top - b.bottom);

        return lines;
    }

    // Overlapping or nested: distance from each edge of the inner
    // box to the matching edge of the outer one.
    const inner = a.width * a.height <= b.width * b.height ? a : b;
    const outer = inner === a ? b : a;
    const cx = inner.left + inner.width / 2;
    const cy = inner.top + inner.height / 2;

    add(outer.left, cy, inner.left, cy, Math.abs(inner.left - outer.left));
    add(inner.right, cy, outer.right, cy, Math.abs(outer.right - inner.right));
    add(cx, outer.top, cx, inner.top, Math.abs(inner.top - outer.top));
    add(cx, inner.bottom, cx, outer.bottom, Math.abs(outer.bottom - inner.bottom));

    return lines;
}

// =====================================================
// DRAWING
// =====================================================

function ensureMeasureOverlay() {
    if (!measureOverlay || !measureOverlay.isConnected) {
        measureOverlay = document.createElement("div");
        measureOverlay.id = "devstyle-measure";
        mountUI(measureOverlay);
    }

    return measureOverlay;
}

function drawBox(container, rect, className) {
    const box = document.createElement("div");

    box.className = className;
    box.style.left = `${rect.left}px`;
    box.style.top = `${rect.top}px`;
    box.style.width = `${rect.width}px`;
    box.style.height = `${rect.height}px`;

    container.appendChild(box);

    return box;
}

function drawLabel(container, x, y, text, className = "devstyle-measure-label") {
    const label = document.createElement("div");

    label.className = className;
    label.textContent = text;
    label.style.left = `${x}px`;
    label.style.top = `${y}px`;

    container.appendChild(label);
}

function drawLine(container, { x1, y1, x2, y2, value, guide = false }) {
    const line = document.createElement("div");
    const horizontal = y1 === y2;

    line.className = `devstyle-measure-line ${horizontal ? "is-horizontal" : "is-vertical"}${guide ? " is-guide" : ""}`;
    line.style.left = `${Math.min(x1, x2)}px`;
    line.style.top = `${Math.min(y1, y2)}px`;
    line.style[horizontal ? "width" : "height"] = `${Math.abs(horizontal ? x2 - x1 : y2 - y1)}px`;

    container.appendChild(line);

    if (!guide) {
        drawLabel(container, (x1 + x2) / 2, (y1 + y2) / 2, formatPx(value));
    }
}

// Padding (green) and margin (orange) of the selected element.
function drawSpacing(container, element) {
    const rect = element.getBoundingClientRect();
    const styles = getComputedStyle(element);
    const side = (prefix, name) => parseFloat(styles[`${prefix}${name}`]) || 0;

    const margin = {
        top: side("margin", "Top"),
        right: side("margin", "Right"),
        bottom: side("margin", "Bottom"),
        left: side("margin", "Left"),
    };

    const border = {
        top: side("border", "TopWidth"),
        right: side("border", "RightWidth"),
        bottom: side("border", "BottomWidth"),
        left: side("border", "LeftWidth"),
    };

    const padding = {
        top: side("padding", "Top"),
        right: side("padding", "Right"),
        bottom: side("padding", "Bottom"),
        left: side("padding", "Left"),
    };

    const marginRect = {
        left: rect.left - margin.left,
        top: rect.top - margin.top,
        width: rect.width + margin.left + margin.right,
        height: rect.height + margin.top + margin.bottom,
    };

    const paddingRect = {
        left: rect.left + border.left,
        top: rect.top + border.top,
        width: rect.width - border.left - border.right,
        height: rect.height - border.top - border.bottom,
    };

    const marginBox = drawBox(container, marginRect, "devstyle-measure-margin");
    marginBox.style.borderWidth = `${margin.top}px ${margin.right}px ${margin.bottom}px ${margin.left}px`;

    const paddingBox = drawBox(container, paddingRect, "devstyle-measure-padding");
    paddingBox.style.borderWidth = `${padding.top}px ${padding.right}px ${padding.bottom}px ${padding.left}px`;

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const tag = (value, x, y, kind) => {
        if (value > 0)
            drawLabel(container, x, y, formatPx(value), `devstyle-measure-label is-${kind}`);
    };

    tag(margin.top, cx, rect.top - margin.top / 2, "margin");
    tag(margin.bottom, cx, rect.bottom + margin.bottom / 2, "margin");
    tag(margin.left, rect.left - margin.left / 2, cy, "margin");
    tag(margin.right, rect.right + margin.right / 2, cy, "margin");

    tag(padding.top, cx, paddingRect.top + padding.top / 2, "padding");
    tag(padding.bottom, cx, paddingRect.top + paddingRect.height - padding.bottom / 2, "padding");
    tag(padding.left, paddingRect.left + padding.left / 2, cy, "padding");
    tag(padding.right, paddingRect.left + paddingRect.width - padding.right / 2, cy, "padding");

    drawLabel(
        container,
        cx,
        rect.bottom + margin.bottom + 12,
        `${formatPx(rect.width)} × ${formatPx(rect.height)}`,
        "devstyle-measure-label is-size",
    );
}

function renderMeasure() {
    if (!canMeasure() || !measureTarget?.isConnected) {
        clearMeasure();
        return;
    }

    const container = ensureMeasureOverlay();

    container.replaceChildren();
    container.classList.toggle("is-pinned", measurePinned);

    const selectedRect = selectedElement.getBoundingClientRect();

    if (measureTarget === selectedElement) {
        drawSpacing(container, selectedElement);
        return;
    }

    const targetRect = measureTarget.getBoundingClientRect();

    drawBox(container, selectedRect, "devstyle-measure-selected");
    drawBox(container, targetRect, "devstyle-measure-target");

    for (const line of getMeasureLines(selectedRect, targetRect)) {
        drawLine(container, line);
    }
}

function clearMeasure() {
    measureTarget = null;
    measurePinned = false;
    measureOverlay?.remove();
    measureOverlay = null;
}

function measureAt(x, y) {
    const target = document.elementFromPoint(x, y);

    if (!target || isDevStyleUI(target)) {
        return;
    }

    if (target !== measureTarget) {
        measureTarget = target;
        renderMeasure();
    }
}

// =====================================================
// EVENTS
// =====================================================

document.addEventListener(
    "keydown",
    (event) => {
        if (event.key === "Escape" && measurePinned) {
            clearMeasure();
            return;
        }

        if (event.key !== "Alt" || !isAltOnly(event) || !canMeasure()) {
            return;
        }

        // Stops Chrome on Windows from moving focus to its menu when Alt is released.
        event.preventDefault();

        altHeld = true;

        if (lastPointer && !measurePinned) {
            measureAt(lastPointer.x, lastPointer.y);
        }
    },
    true,
);

document.addEventListener(
    "keyup",
    (event) => {
        if (event.key !== "Alt") {
            return;
        }

        if (altHeld) {
            event.preventDefault();
        }

        altHeld = false;

        if (!measurePinned) {
            clearMeasure();
        }
    },
    true,
);

document.addEventListener(
    "mousemove",
    (event) => {
        lastPointer = { x: event.clientX, y: event.clientY };

        if (!event.altKey) {
            if (altHeld && !measurePinned) {
                altHeld = false;
                clearMeasure();
            }
            return;
        }

        if (isAltOnly(event) && canMeasure() && !measurePinned) {
            altHeld = true;
            measureAt(event.clientX, event.clientY);
        }
    },
    true,
);

// Alt+click pins the measurement (and stops Chrome's
// Alt+click-to-download on links).
document.addEventListener(
    "click",
    (event) => {
        if (!isAltOnly(event) || !canMeasure() || isDevStyleUI(event.target)) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        measurePinned = false;
        measureAt(event.clientX, event.clientY);
        measurePinned = Boolean(measureTarget);
        renderMeasure();

        setStatus(measurePinned ? "Measurement pinned. Esc to clear." : "");
    },
    true,
);

window.addEventListener("scroll", () => measureTarget && renderMeasure(), true);
window.addEventListener("resize", () => measureTarget && renderMeasure());

// Focus leaving the window (Alt+Tab) would leave Alt "held".
window.addEventListener("blur", () => {
    altHeld = false;
    if (!measurePinned) clearMeasure();
});
