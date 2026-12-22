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
// UI ROOT (SHADOW DOM)
//
// All DevStyle UI (panel, highlights, overlays) lives in
// one shadow root, so the page's CSS can't restyle it and
// DevStyle's CSS can't leak into the page.
// =====================================================

let uiHost = null;

let uiRoot = null;

let savedUserSelect = null;

// Keyboard and focus events from DevStyle's own inputs stop at
// the host, so page shortcuts (like "/" or "s" to focus a search
// box) don't fire while you type in the panel. DevStyle's own
// shortcut listener runs earlier, in the capture phase.
const ISOLATED_EVENTS = ["keydown", "keyup", "keypress", "focusin", "focusout"];

function getUIRoot() {
    if (uiRoot && uiHost.isConnected) {
        return uiRoot;
    }

    uiHost = document.createElement("devstyle-root");

    // Inline !important beats any page rule that targets the host.
    uiHost.style.cssText = [
        "all: initial !important",
        "display: block !important",
        "position: fixed !important",
        "top: 0 !important",
        "left: 0 !important",
        "width: 0 !important",
        "height: 0 !important",
        "z-index: 2147483647 !important",
    ].join(";");

    uiRoot = uiHost.attachShadow({ mode: "open" });

    // Constructable stylesheets are not blocked by a page's
    // Content-Security-Policy, unlike <style> tags.
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(DEVSTYLE_CSS);

    uiRoot.adoptedStyleSheets = [sheet];

    for (const type of ISOLATED_EVENTS) {
        uiHost.addEventListener(type, (event) => event.stopPropagation());
    }

    document.documentElement.appendChild(uiHost);

    applyTheme();

    return uiRoot;
}

function mountUI(node) {
    getUIRoot().appendChild(node);
}

function uiById(id) {
    return uiRoot ? uiRoot.getElementById(id) : null;
}

// True for the shadow host and anything inside it. Events from
// inside the shadow root reach document listeners with the host
// as their target.
function isDevStyleUI(node) {
    return Boolean(uiHost && node && (node === uiHost || uiHost.contains(node)));
}

// Turns off text selection on the page while dragging, then
// puts back whatever inline value the page had.
function setPageSelectable(selectable) {
    const body = document.body;

    if (!body) {
        return;
    }

    if (!selectable) {
        if (savedUserSelect === null) {
            savedUserSelect = body.style.getPropertyValue("user-select");
        }

        body.style.setProperty("user-select", "none");
    } else if (savedUserSelect !== null) {
        if (savedUserSelect) {
            body.style.setProperty("user-select", savedUserSelect);
        } else {
            body.style.removeProperty("user-select");
        }

        savedUserSelect = null;
    }
}
