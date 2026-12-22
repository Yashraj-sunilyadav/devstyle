// =====================================================
// BOOTSTRAP CATEGORY
// Detects common Bootstrap utility/layout classes
// =====================================================
// =====================================================
// BOOTSTRAP CATEGORY
// =====================================================

// =====================================================
// UNIVERSAL LAYOUT INSPECTOR CATEGORY
// Works for EVERY selected element
// =====================================================
// =====================================================
// UNIVERSAL LAYOUT INSPECTOR
// VISUAL COMPONENT STRUCTURE
// =====================================================

// =====================================================
// UNIVERSAL LAYOUT INSPECTOR
// =====================================================

function renderUniversalLayoutCategory(element) {
    if (!element) {
        return "";
    }

    return `

        <section
            class="devstyle-category"
            data-category="layout-inspector"
        >

            <button
                type="button"
                class="devstyle-category-header"
                data-category-toggle="layout-inspector"
            >

                <span class="devstyle-category-left">

                    <span class="devstyle-category-icon">
                        ▦
                    </span>

                    <span>
                        Layout Inspector
                    </span>

                </span>


                <span class="devstyle-arrow">
                    ⌄
                </span>

            </button>


            <div
                class="devstyle-category-content"
                data-category-content="layout-inspector"
            >

                <!-- =====================================
                     TOOLBAR
                ====================================== -->

                <div class="devstyle-layout-toolbar">

                    <div class="devstyle-layout-toolbar-info">

                        <div class="devstyle-layout-title">
                            Component Structure
                        </div>

                        <div class="devstyle-layout-subtitle">
                            Visual hierarchy of this element
                        </div>

                    </div>


                    <button
                        type="button"
                        id="devstyle-layout-inspector-button"
                        class="devstyle-layout-show-button"
                    >
                        Show
                    </button>

                </div>


                <!-- =====================================
                     COMPONENT TREE
                ====================================== -->

                <div
                    id="devstyle-layout-tree"
                    class="devstyle-layout-tree"
                >

                    ${renderUniversalLayoutTree(element, 0, 6)}

                </div>


                <!-- =====================================
                     FOOTER
                ====================================== -->

                <div class="devstyle-layout-footer">

                    <span>
                        Click an element to inspect
                    </span>

                    <span>
                        ${countLayoutElements(element)}
                        elements
                    </span>

                </div>

            </div>

        </section>

    `;
}

// =====================================================
// UNIVERSAL LAYOUT TREE
// =====================================================

function renderUniversalLayoutTree(element, depth = 0, maxDepth = 6) {
    if (!element) {
        return "";
    }

    const children = Array.from(element.children).filter((child) => isLayoutVisible(child));

    const styles = getComputedStyle(element);

    const rect = element.getBoundingClientRect();

    const layoutType = getLayoutType(styles);

    // -----------------------------------------
    // ELEMENT NAME
    // -----------------------------------------

    let elementName = "";

    if (element.id) {
        elementName = `#${element.id}`;
    } else if (typeof element.className === "string" && element.className.trim()) {
        elementName = "." + element.className.trim().split(/\s+/).slice(0, 2).join(".");
    }

    // -----------------------------------------
    // CHILDREN LAYOUT
    // -----------------------------------------

    let childrenClass = "devstyle-layout-children-normal";

    if (styles.display === "flex" || styles.display === "inline-flex") {
        childrenClass = "devstyle-layout-children-flex";
    } else if (styles.display === "grid" || styles.display === "inline-grid") {
        childrenClass = "devstyle-layout-children-grid";
    }

    return `

        <div
            class="devstyle-layout-tree-node"
            data-layout-element="true"
            data-layout-depth="${depth}"
            style="margin-left:${depth * 8}px"
        >


            <!-- =====================================
                 ELEMENT ROW
            ====================================== -->

            <div
                class="devstyle-layout-tree-row"
                data-layout-target="true"
            >

                <span
                    class="devstyle-layout-tree-arrow"
                >

                    ${children.length > 0 && depth < maxDepth ? "▾" : "·"}

                </span>


                <span
                    class="devstyle-layout-tree-tag"
                >
                    ${element.tagName.toLowerCase()}
                </span>


                ${
                    elementName
                        ? `

                            <span
                                class="devstyle-layout-tree-name"
                            >
                                ${escapeHTML(elementName)}
                            </span>

                        `
                        : ""
                }


                <span
                    class="devstyle-layout-tree-type"
                >
                    ${layoutType}
                </span>


                <span
                    class="devstyle-layout-tree-size"
                >
                    ${Math.round(rect.width)}
                    ×
                    ${Math.round(rect.height)}
                </span>

            </div>


            <!-- =====================================
                 CHILDREN
            ====================================== -->

            ${
                children.length > 0 && depth < maxDepth
                    ? `

                        <div
                            class="
                                devstyle-layout-tree-children
                                ${childrenClass}
                            "
                        >

                            ${children
                                .map((child) =>
                                    renderUniversalLayoutTree(child, depth + 1, maxDepth),
                                )
                                .join("")}

                        </div>

                    `
                    : ""
            }

        </div>

    `;
}
// =====================================================
// COUNT LAYOUT ELEMENTS
// =====================================================

function countLayoutElements(element) {
    if (!element) {
        return 0;
    }

    let count = 1;

    const children = Array.from(element.querySelectorAll("*"));

    children.forEach((child) => {
        if (isLayoutVisible(child)) {
            count++;
        }
    });

    return count;
}

// =====================================================
// LAYOUT HELPERS
// =====================================================

function isLayoutVisible(element) {
    if (!element) {
        return false;
    }

    // Never inspect DevStyle itself
    if (element.id === "devstyle-panel" || element.closest("#devstyle-panel")) {
        return false;
    }

    const styles = getComputedStyle(element);

    const rect = element.getBoundingClientRect();

    if (styles.display === "none" || styles.visibility === "hidden") {
        return false;
    }

    if (rect.width <= 0 || rect.height <= 0) {
        return false;
    }

    return true;
}

// =====================================================
// LAYOUT TYPE
// =====================================================

function getLayoutType(styles) {
    if (styles.display === "flex" || styles.display === "inline-flex") {
        return "Flex";
    }

    if (styles.display === "grid" || styles.display === "inline-grid") {
        return "Grid";
    }

    if (styles.position === "absolute") {
        return "Absolute";
    }

    if (styles.position === "fixed") {
        return "Fixed";
    }

    return styles.display;
}

// =====================================================
// ELEMENT NAME
// =====================================================

function getLayoutElementName(element) {
    let name = element.tagName.toLowerCase();

    if (element.id) {
        name += ` #${element.id}`;
    }

    if (typeof element.className === "string" && element.className.trim()) {
        const classes = element.className.trim().split(/\s+/).slice(0, 2);

        name += `.${classes.join(".")}`;
    }

    return name;
}

// =====================================================
// SELECTOR
// =====================================================

function getLayoutSelector(element) {
    let selector = element.tagName.toLowerCase();

    if (element.id) {
        selector += `#${element.id}`;
    } else if (typeof element.className === "string" && element.className.trim()) {
        selector += "." + element.className.trim().split(/\s+/).slice(0, 3).join(".");
    }

    return selector;
}

// =====================================================
// BOX VALUES
// =====================================================

function formatBoxValues(styles, type) {
    return [
        styles[`${type}Top`],

        styles[`${type}Right`],

        styles[`${type}Bottom`],

        styles[`${type}Left`],
    ].join("  ");
}

// =====================================================
// BORDER VALUES
// =====================================================

function formatBorderValues(styles) {
    return [
        styles.borderTopWidth,

        styles.borderRightWidth,

        styles.borderBottomWidth,

        styles.borderLeftWidth,
    ].join("  ");
}
// =====================================================
// BOOTSTRAP GUTTER OPTIONS
// =====================================================
// =====================================================
// START UNIVERSAL LAYOUT INSPECTOR
// =====================================================

function startUniversalLayoutInspector(element) {
    if (!element) {
        return;
    }

    stopUniversalLayoutInspector();

    layoutInspectorActive = true;

    layoutInspectorRoot = element;

    layoutInspectorOverlay = document.createElement("div");

    layoutInspectorOverlay.id = "devstyle-universal-layout-overlay";

    Object.assign(layoutInspectorOverlay.style, {
        position: "fixed",

        left: "0",

        top: "0",

        width: "100vw",

        height: "100vh",

        zIndex: "2147483640",

        pointerEvents: "none",
    });

    document.documentElement.appendChild(layoutInspectorOverlay);

    updateUniversalLayoutOverlay();

    window.addEventListener("scroll", updateUniversalLayoutOverlay, true);

    window.addEventListener("resize", updateUniversalLayoutOverlay);
}

// =====================================================
// BOOTSTRAP COLUMN OPTIONS
// =====================================================

// =====================================================
// UPDATE OVERLAY
// =====================================================

function updateUniversalLayoutOverlay() {
    if (!layoutInspectorActive || !layoutInspectorRoot || !layoutInspectorOverlay) {
        return;
    }

    if (layoutInspectorFrame) {
        return;
    }

    layoutInspectorFrame = requestAnimationFrame(() => {
        layoutInspectorFrame = null;

        layoutInspectorOverlay.innerHTML = "";

        renderUniversalOverlayNode(layoutInspectorRoot, 0, 6);
    });
}

// =====================================================
// BOOTSTRAP NUMBER OPTIONS
// =====================================================

// =====================================================
// RENDER VISUAL NODE
// =====================================================

function renderUniversalOverlayNode(element, depth, maxDepth) {
    if (depth > maxDepth || !isLayoutVisible(element)) {
        return;
    }

    const rect = element.getBoundingClientRect();

    const styles = getComputedStyle(element);

    const box = document.createElement("div");

    box.className = "devstyle-universal-layout-box";

    Object.assign(box.style, {
        position: "fixed",

        left: `${rect.left}px`,

        top: `${rect.top}px`,

        width: `${rect.width}px`,

        height: `${rect.height}px`,

        boxSizing: "border-box",

        pointerEvents: "none",

        zIndex: String(2147483640 - depth),
    });

    // =========================================
    // ADAPTIVE STROKE
    // =========================================

    const area = rect.width * rect.height;

    let width;

    if (depth === 0) {
        width = 3;
    } else if (area > 250000) {
        width = 2.5;
    } else if (area > 80000) {
        width = 2;
    } else if (area > 20000) {
        width = 1.5;
    } else {
        width = 1;
    }

    box.style.border = `${width}px solid rgba(70, 140, 255, ${Math.max(0.25, 0.8 - depth * 0.09)})`;

    // =========================================
    // LABEL ONLY FOR IMPORTANT ELEMENTS
    // =========================================

    if (depth <= 2 && rect.width >= 80 && rect.height >= 25) {
        const label = document.createElement("div");

        label.className = "devstyle-universal-layout-label";

        label.textContent = `${getLayoutElementName(element)}  ${Math.round(rect.width)} × ${Math.round(rect.height)}`;

        Object.assign(label.style, {
            position: "absolute",

            left: "0",

            top: "0",

            transform: "translateY(-100%)",

            maxWidth: `${Math.min(300, Math.max(100, rect.width))}px`,

            overflow: "hidden",

            textOverflow: "ellipsis",

            whiteSpace: "nowrap",

            padding: depth === 0 ? "4px 7px" : "2px 5px",

            fontSize: depth === 0 ? "11px" : "9px",

            lineHeight: "1.3",

            background: "rgba(15,15,20,.92)",

            color: "#ffffff",

            borderRadius: "3px",
        });

        box.appendChild(label);
    }

    layoutInspectorOverlay.appendChild(box);

    // =========================================
    // CHILDREN
    // =========================================

    if (depth < maxDepth) {
        Array.from(element.children)
            .filter((child) => isLayoutVisible(child))
            .forEach((child) => {
                renderUniversalOverlayNode(child, depth + 1, maxDepth);
            });
    }
}
// =====================================================
// DETECT BOOTSTRAP
// =====================================================

// =====================================================
// STOP UNIVERSAL LAYOUT INSPECTOR
// =====================================================

function stopUniversalLayoutInspector() {
    layoutInspectorActive = false;

    layoutInspectorRoot = null;

    if (layoutInspectorFrame) {
        cancelAnimationFrame(layoutInspectorFrame);

        layoutInspectorFrame = null;
    }

    window.removeEventListener("scroll", updateUniversalLayoutOverlay, true);

    window.removeEventListener("resize", updateUniversalLayoutOverlay);

    if (layoutInspectorOverlay) {
        layoutInspectorOverlay.remove();

        layoutInspectorOverlay = null;
    }
}

// =====================================================
// LAYOUT TREE HELPERS
// These were called by the tree and shortcuts but were
// missing, so hovering or clicking a tree row threw a
// ReferenceError.
// =====================================================

let layoutHighlight = null;

function highlightLayoutElement(target) {
    if (!target || !target.isConnected) {
        clearLayoutHighlight();
        return;
    }

    if (!layoutHighlight) {
        layoutHighlight = document.createElement("div");
        layoutHighlight.id = "devstyle-layout-highlight";
        mountUI(layoutHighlight);
    }

    const rect = target.getBoundingClientRect();

    layoutHighlight.style.left = `${rect.left}px`;
    layoutHighlight.style.top = `${rect.top}px`;
    layoutHighlight.style.width = `${rect.width}px`;
    layoutHighlight.style.height = `${rect.height}px`;
}

function clearLayoutHighlight() {
    if (layoutHighlight) {
        layoutHighlight.remove();
        layoutHighlight = null;
    }
}

// The tree mirrors the DOM: each tree node's children are the
// visible element children of the matching DOM element. Walk
// up the tree to get the index path, then follow it in the DOM.
function findLayoutElementFromTree(node, rootElement) {
    if (!node || !rootElement) {
        return null;
    }

    const path = [];
    let current = node;

    while (current) {
        const parentNode = current.parentElement?.closest("[data-layout-element]");

        if (!parentNode) {
            break;
        }

        const siblings = Array.from(current.parentElement.children).filter((child) =>
            child.matches("[data-layout-element]"),
        );

        path.unshift(siblings.indexOf(current));
        current = parentNode;
    }

    let target = rootElement;

    for (const index of path) {
        const children = Array.from(target.children).filter((child) => isLayoutVisible(child));
        target = children[index];

        if (!target) {
            return null;
        }
    }

    return target;
}

// Splits a grid-template value into tracks without breaking
// functions like repeat(2, 1fr) or minmax(0, 1fr).
function parseGridTrackValues(value) {
    const tracks = [];
    let depth = 0;
    let current = "";

    for (const char of String(value || "").trim()) {
        if (char === "(") depth++;
        if (char === ")") depth--;

        if (/\s/.test(char) && depth === 0) {
            if (current) tracks.push(current);
            current = "";
        } else {
            current += char;
        }
    }

    if (current && current !== "none") tracks.push(current);

    return tracks;
}
