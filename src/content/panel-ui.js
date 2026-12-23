// =====================================================
// PANEL TABS, MENUS AND EXPORT
//
// Edit   - the visual controls
// Code   - the code in CSS / Tailwind / Bootstrap / React,
//          CSS you can type, and the HTML editor
// Export - assets (selected element or the whole page), a full
//          page image, and the design system
// =====================================================

// "edit" | "code" | "export", kept while the panel re-renders.
let panelTab = "edit";

function renderPanelTabs() {
    const tab = (id, label) =>
        `<button type="button" role="tab" data-panel-tab="${id}" aria-selected="${panelTab === id}" class="${panelTab === id ? "is-active" : ""}">${label}</button>`;

    return `
        <nav class="devstyle-tabs">
            <div class="devstyle-tab-list" role="tablist" aria-label="DevStyle">
                ${tab("edit", "Edit")}
                ${tab("code", "Code")}
                ${tab("export", "Export")}
            </div>
            <div class="devstyle-tab-tools">
                <button type="button" id="devstyle-hide-element" class="devstyle-icon-button" aria-pressed="false"
                    title="Hide this element (it can be shown again)" aria-label="Hide element">${icon("eye")}</button>
                <div class="devstyle-more">
                    <button type="button" id="devstyle-more" class="devstyle-icon-button" aria-haspopup="menu"
                        aria-expanded="false" title="More" aria-label="More actions">${icon("dots")}</button>
                    <div class="devstyle-menu devstyle-more-menu" id="devstyle-more-menu" role="menu" hidden>
                        <button type="button" role="menuitem" id="devstyle-edit-text">${icon("type", 14)}<span>Edit text</span><kbd>Double-click</kbd></button>
                        <button type="button" role="menuitem" id="devstyle-remove-element">${icon("trash", 14)}<span>Remove element</span></button>
                        <button type="button" role="menuitem" id="devstyle-menu-assets">${icon("image", 14)}<span>Page assets…</span></button>
                    </div>
                </div>
            </div>
        </nav>
    `;
}

function setupPanelTabs(element) {
    panel.querySelectorAll("[data-panel-tab]").forEach((button) => {
        button.addEventListener("click", () => switchPanelTab(button.dataset.panelTab));
    });

    setupMenu("devstyle-state-toggle", "devstyle-state-bar");
    setupMenu("devstyle-more", "devstyle-more-menu");

    uiById("devstyle-menu-assets")?.addEventListener("click", openAssetsDialog);

    if (panelTab === "code") setupCodeTab(element);
    if (panelTab === "export") setupExportTab(element);
}

function switchPanelTab(tab) {
    if (tab === panelTab) return;

    panelTab = tab;

    // Code and Export are built when shown, so they're current.
    refreshEditor();
}

// ---------- menus ----------

function setupMenu(buttonId, menuId) {
    const button = uiById(buttonId);
    const menu = uiById(menuId);

    if (!button || !menu) return;

    const close = () => {
        menu.hidden = true;
        button.setAttribute("aria-expanded", "false");
        uiRoot.removeEventListener("pointerdown", onOutside, true);
    };

    const onOutside = (event) => {
        if (!menu.contains(event.target) && !button.contains(event.target)) close();
    };

    button.addEventListener("click", () => {
        if (!menu.hidden) {
            close();
            return;
        }

        menu.hidden = false;
        button.setAttribute("aria-expanded", "true");
        uiRoot.addEventListener("pointerdown", onOutside, true);
        menu.querySelector("button:not(:disabled)")?.focus();
    });

    menu.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            event.stopPropagation();
            close();
            button.focus();
        }

        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const items = [...menu.querySelectorAll("button:not(:disabled)")];
            const index = items.indexOf(uiRoot.activeElement);
            items[
                (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length
            ]?.focus();
        }
    });

    // Choosing an item closes the menu.
    menu.addEventListener("click", (event) => {
        if (event.target.closest("button")) close();
    });
}

// ---------- export tab ----------

function exportRow({
    iconName,
    title,
    detail,
    detailId,
    buttonId,
    buttonLabel,
    disabled = false,
    title2 = "",
}) {
    return `
        <div class="dx-row">
            <span class="dx-icon">${icon(iconName, 15)}</span>
            <div class="dx-text">
                <strong>${title}</strong>
                <span ${detailId ? `id="${detailId}"` : ""}>${detail}</span>
            </div>
            <button type="button" class="dx-button" id="${buttonId}" ${disabled ? "disabled" : ""} ${title2 ? `title="${title2}"` : ""}>${buttonLabel}</button>
        </div>
    `;
}

function renderExportTab(element) {
    const tag = escapeHTML(element.tagName.toLowerCase());

    return `
        <div class="devstyle-export">
            <section class="dx-group">
                <h3 class="dx-label">Assets</h3>
                <div class="dx-list">
                    ${exportRow({ iconName: "pick", title: `Selected &lt;${tag}&gt;`, detail: "Counting…", detailId: "devstyle-export-selection-count", buttonId: "devstyle-export-selection", buttonLabel: "Download", disabled: true, title2: "Images and SVGs inside the selected element" })}
                    ${exportRow({ iconName: "image", title: "Whole page", detail: "Counting…", detailId: "devstyle-export-all-count", buttonId: "devstyle-export-all", buttonLabel: "Download", disabled: true, title2: "Every image, SVG, icon, video and font, as one ZIP" })}
                    <div class="dx-row dx-sub">
                        <button type="button" class="dx-chip" id="devstyle-export-svgs" disabled>SVGs<span id="devstyle-export-svgs-count"></span></button>
                        <button type="button" class="dx-chip" id="devstyle-export-images" disabled>Images<span id="devstyle-export-images-count"></span></button>
                        <button type="button" class="dx-link" id="devstyle-open-assets">Browse all${icon("chevron", 11)}</button>
                    </div>
                </div>
            </section>

            <section class="dx-group">
                <h3 class="dx-label">Screenshot</h3>
                <div class="dx-list">
                    ${exportRow({ iconName: "fullPage", title: "Full page", detail: "PNG, top to bottom", buttonId: "devstyle-export-screenshot", buttonLabel: "Download" })}
                </div>
            </section>

            <section class="dx-group">
                <h3 class="dx-label">Design system</h3>
                <div class="dx-list">
                    ${exportRow({ iconName: "sparkle", title: "DESIGN.md for AI", detail: "Colors, fonts, layout, components", buttonId: "devstyle-design-copy-md", buttonLabel: "Copy", title2: "Copy it, then paste it into any AI" })}
                    ${exportRow({ iconName: "palette", title: "Style guide", detail: "Everything on one page", buttonId: "devstyle-design-preview", buttonLabel: "Preview" })}
                    ${exportRow({ iconName: "braces", title: "Token files", detail: "Tokens, CSS variables, Tailwind", buttonId: "devstyle-design-download", buttonLabel: "Download", title2: "Download all as a ZIP" })}
                </div>
            </section>

            <div class="devstyle-export-note" id="devstyle-export-note" role="status"></div>
        </div>
    `;
}

function setupExportTab(element) {
    uiById("devstyle-open-assets")?.addEventListener("click", openAssetsDialog);
    uiById("devstyle-export-screenshot")?.addEventListener("click", downloadFullPageImage);
    uiById("devstyle-design-copy-md")?.addEventListener("click", copyDesignMarkdown);
    uiById("devstyle-design-preview")?.addEventListener("click", openDesignPreview);
    uiById("devstyle-design-download")?.addEventListener("click", downloadDesignSystem);

    // Counting walks the page, so it runs after the tab is drawn.
    requestAnimationFrame(() => fillExportAssetCounts(element));
}

function fillExportAssetCounts(element) {
    if (!panel || panelTab !== "export") return;

    const page = getPageAssets();
    const inside = element.isConnected ? collectAssets(element) : [];
    const files = (n) => `${n} file${n === 1 ? "" : "s"}`;

    const groups = [
        [
            "devstyle-export-selection",
            inside,
            "element",
            (n) => (n ? `${files(n)} inside` : "No images or SVGs inside"),
        ],
        ["devstyle-export-all", page, "assets", (n) => `${files(n)}${n > 1 ? " · ZIP" : ""}`],
        ["devstyle-export-svgs", page.filter((a) => a.kind === "svg"), "svgs", (n) => ` ${n}`],
        [
            "devstyle-export-images",
            page.filter((a) => a.kind === "image" || a.kind === "icon"),
            "images",
            (n) => ` ${n}`,
        ],
    ];

    for (const [id, assets, label, describe] of groups) {
        const button = uiById(id);

        if (!button) continue;

        button.disabled = assets.length === 0;
        uiById(`${id}-count`).textContent = describe(assets.length);
        button.onclick = () => downloadAssets(assets, label);
    }
}

// Page assets are cached for a few seconds: the Export tab and
// the dialog both use them.
let pageAssetsCache = null;

function getPageAssets() {
    if (!pageAssetsCache || Date.now() - pageAssetsCache.time > 5000) {
        pageAssetsCache = { time: Date.now(), assets: collectAssets() };
    }

    return pageAssetsCache.assets;
}

function setExportNote(text) {
    const note = uiById("devstyle-export-note");

    if (note) note.textContent = text;
}
