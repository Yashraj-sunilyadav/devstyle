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

function renderExportTab(element) {
    const tag = escapeHTML(element.tagName.toLowerCase());

    return `
        <div class="devstyle-export">
            <section class="devstyle-export-card">
                <header><span class="devstyle-export-icon">${icon("pick")}</span><div><h3>Selected element</h3><p>Images and SVGs in &lt;${tag}&gt; and what's inside it.</p></div></header>
                <div class="devstyle-export-row">
                    <div class="devstyle-export-row-text">
                        <strong>&lt;${tag}&gt;</strong>
                        <span id="devstyle-export-selection-count">Counting…</span>
                    </div>
                    <button type="button" class="devstyle-mini-primary" id="devstyle-export-selection" disabled>${icon("download", 14)}<span>Download</span></button>
                </div>
            </section>

            <section class="devstyle-export-card">
                <header><span class="devstyle-export-icon">${icon("image")}</span><div><h3>All assets</h3><p>Every image, SVG, icon, video and font on this page.</p></div></header>
                <div class="devstyle-export-row">
                    <div class="devstyle-export-row-text">
                        <strong>Whole page</strong>
                        <span id="devstyle-export-all-count">Counting…</span>
                    </div>
                    <button type="button" class="devstyle-mini-primary" id="devstyle-export-all" disabled>${icon("download", 14)}<span>Download ZIP</span></button>
                </div>
                <div class="devstyle-export-quick">
                    <button type="button" id="devstyle-export-svgs" disabled>Only SVGs<span id="devstyle-export-svgs-count"></span></button>
                    <button type="button" id="devstyle-export-images" disabled>Only images<span id="devstyle-export-images-count"></span></button>
                    <button type="button" class="devstyle-export-browse" id="devstyle-open-assets">Browse${icon("chevron", 12)}</button>
                </div>
            </section>

            <section class="devstyle-export-card">
                <header><span class="devstyle-export-icon">${icon("image")}</span><div><h3>Full page image</h3><p>A PNG of the whole page, top to bottom.</p></div></header>
                <button type="button" class="devstyle-mini-primary devstyle-export-wide" id="devstyle-export-screenshot">${icon("download", 14)}<span>Download PNG</span></button>
            </section>

            <section class="devstyle-export-card">
                <header><span class="devstyle-export-icon">${icon("palette")}</span><div><h3>Design system</h3><p>Fonts, colors and action colors, icons, spacing, shapes, the page skeleton and components, written for AI.</p></div></header>
                <div class="devstyle-export-actions">
                    <button type="button" class="devstyle-copy" id="devstyle-design-copy-md" title="Copy DESIGN.md to paste into an AI">Copy for AI</button>
                    <button type="button" class="devstyle-copy-secondary" id="devstyle-design-preview">Preview</button>
                    <button type="button" class="devstyle-icon-button" id="devstyle-design-download" title="Download DESIGN.md, tokens, CSS variables and Tailwind config" aria-label="Download design system">${icon("download")}</button>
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
            (n) => (n ? files(n) : "No images or SVGs inside"),
        ],
        ["devstyle-export-all", page, "assets", (n) => `${files(n)}${n > 1 ? " · one ZIP" : ""}`],
        ["devstyle-export-svgs", page.filter((a) => a.kind === "svg"), "svgs", (n) => ` · ${n}`],
        [
            "devstyle-export-images",
            page.filter((a) => a.kind === "image" || a.kind === "icon"),
            "images",
            (n) => ` · ${n}`,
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
