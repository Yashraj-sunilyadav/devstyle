// =====================================================
// PANEL TABS, MENUS AND EXPORT
//
// Edit   - the visual controls
// Code   - the code in CSS / Tailwind / Bootstrap / React,
//          CSS you can type, and the HTML editor
// Export - copy or download code, download assets,
//          design system (coming)
// =====================================================

// "edit" | "code" | "export", kept while the panel re-renders.
let panelTab = "edit";

const CODE_FILE_TYPES = {
    css: { ext: "css", type: "text/css" },
    tailwind: { ext: "txt", type: "text/plain" },
    bootstrap: { ext: "html", type: "text/html" },
    react: { ext: "jsx", type: "text/plain" },
};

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

function renderFormatChips() {
    return `
        <div class="devstyle-format-chips" role="group" aria-label="Code format">
            ${Object.entries(EXPORT_FORMATS)
                .map(
                    ([id, { label }]) =>
                        `<button type="button" data-export-format="${id}">${label}</button>`,
                )
                .join("")}
        </div>
    `;
}

function renderExportTab(element) {
    const assetRow = (id, label, detail) => `
        <div class="devstyle-export-row">
            <div class="devstyle-export-row-text">
                <strong>${label}</strong>
                <span id="${id}-count">${detail}</span>
            </div>
            <button type="button" class="devstyle-icon-button" id="${id}" title="Download" aria-label="Download ${label}" disabled>${icon("download")}</button>
        </div>
    `;

    return `
        <div class="devstyle-export">
            <section class="devstyle-export-card">
                <header><span class="devstyle-export-icon">${icon("braces")}</span><div><h3>Code</h3><p>Your changes, ready to paste into your project.</p></div></header>
                ${renderFormatChips()}
                <div class="devstyle-export-actions">
                    <button id="devstyle-copy" class="devstyle-copy" type="button" title="Copy this element's changes">Copy CSS</button>
                    <button id="devstyle-copy-all" class="devstyle-copy-secondary" type="button" title="Copy every edited element">Copy all</button>
                    <button id="devstyle-download-code" class="devstyle-icon-button" type="button" title="Download all changes as a file" aria-label="Download code file">${icon("download")}</button>
                </div>
            </section>

            <section class="devstyle-export-card">
                <header><span class="devstyle-export-icon">${icon("image")}</span><div><h3>Assets</h3><p>Images, SVGs, icons, videos and fonts.</p></div></header>
                ${assetRow("devstyle-export-selection", `This element`, `&lt;${escapeHTML(element.tagName.toLowerCase())}&gt; and what's inside`)}
                ${assetRow("devstyle-export-svgs", "All SVGs on the page", "Counting…")}
                ${assetRow("devstyle-export-images", "All images on the page", "Counting…")}
                <button type="button" class="devstyle-export-browse" id="devstyle-open-assets">Browse all assets${icon("chevron", 12)}</button>
            </section>

            <section class="devstyle-export-card is-soon">
                <header><span class="devstyle-export-icon">${icon("palette")}</span><div><h3>Design system <span class="devstyle-soon">Soon</span></h3><p>Colors, type, spacing and components as tokens and an AI-ready DESIGN.md.</p></div></header>
            </section>

            <div class="devstyle-export-note" id="devstyle-export-note" role="status"></div>
        </div>
    `;
}

function setupExportTab(element) {
    uiById("devstyle-copy")?.addEventListener("click", () => copyChangedCSS(element));
    uiById("devstyle-copy-all")?.addEventListener("click", copyAllChangedCSS);
    uiById("devstyle-download-code")?.addEventListener("click", downloadCodeFile);
    uiById("devstyle-open-assets")?.addEventListener("click", openAssetsDialog);

    updateExportFormatUI();
    updateChangeUI();

    // Counting walks the page, so it runs after the tab is drawn.
    requestAnimationFrame(() => fillExportAssetCounts(element));
}

function fillExportAssetCounts(element) {
    if (!panel || panelTab !== "export") return;

    const page = getPageAssets();
    const inside = element.isConnected ? collectAssets(element) : [];

    const groups = {
        "devstyle-export-selection": inside,
        "devstyle-export-svgs": page.filter((asset) => asset.kind === "svg"),
        "devstyle-export-images": page.filter(
            (asset) => asset.kind === "image" || asset.kind === "icon",
        ),
    };

    for (const [id, assets] of Object.entries(groups)) {
        const button = uiById(id);
        const count = uiById(`${id}-count`);

        if (!button) continue;

        button.disabled = assets.length === 0;
        count.textContent =
            id === "devstyle-export-selection"
                ? assets.length
                    ? `${assets.length} file${assets.length === 1 ? "" : "s"} in <${element.tagName.toLowerCase()}>`
                    : `No images or SVGs in <${element.tagName.toLowerCase()}>`
                : `${assets.length} file${assets.length === 1 ? "" : "s"}${assets.length > 1 ? " · ZIP" : ""}`;

        button.onclick = () =>
            downloadAssets(
                assets,
                id === "devstyle-export-selection" ? "element" : id.split("-").pop(),
            );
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

function downloadCodeFile() {
    const blocks = getChangedElements()
        .map((element) => buildExport(element, exportFormat, true))
        .filter(Boolean);

    if (hasPageCSS() && exportFormat === "css") blocks.push(`/* Page CSS */\n${pageCSS.trim()}`);

    if (!blocks.length) {
        setStatus("No changes to export yet");
        return;
    }

    const { ext, type } = CODE_FILE_TYPES[exportFormat];
    const host = location.hostname.replace(/^www\./, "") || "page";
    const name = `${host}-devstyle.${ext}`;

    saveBlob(
        new Blob([withFontImports(blocks.join("\n\n"), getChangedElements())], { type }),
        name,
    );
    setStatus(`Saved ${name}`);
}
