let inspecting = false;

let selectedElement = null;

let highlight = null;

let panel = null;

let panelDragging = false;

let dragStartX = 0;

let dragStartY = 0;

let panelStartLeft = 0;

let panelStartTop = 0;
let layoutInspectorActive = false;
let layoutInspectorOverlay = null;
let layoutInspectorRoot = null;
let layoutInspectorFrame = null;

// =====================================================
// UI MOUNTING
// Every DevStyle element (panel, highlights, overlays)
// is added through mountUI so it lives in one place.
// =====================================================

function mountUI(node) {
    document.documentElement.appendChild(node);
}
