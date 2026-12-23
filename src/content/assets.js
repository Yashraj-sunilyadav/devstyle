// =====================================================
// PAGE ASSETS
//
// Finds the images, SVGs, icons, videos and fonts this page uses
// and downloads them one by one or as a ZIP.
//
// Files are read here when the page's own rules allow it (same
// site, open CORS, data: URLs). Files on other sites are fetched
// by the background worker, which needs the optional "all sites"
// permission; DevStyle asks for it the first time it's needed.
// =====================================================

const ASSET_KINDS = {
    image: { label: "Images", folder: "images" },
    svg: { label: "SVG", folder: "svg" },
    icon: { label: "Icons", folder: "icons" },
    video: { label: "Video", folder: "video" },
    font: { label: "Fonts", folder: "fonts" },
};

const MAX_ELEMENTS_SCANNED = 6000;

const MAX_ZIP_BYTES = 300 * 1024 * 1024;

let assetList = [];

let assetFilter = "all";

const assetSelection = new Set();

function absoluteURL(url, base = location.href) {
    try {
        return new URL(url, base).href;
    } catch {
        return null;
    }
}

function guessKind(url, fallback = "image") {
    const path = url.startsWith("data:") ? url.slice(5, 40) : new URL(url).pathname.toLowerCase();

    if (/svg/.test(path)) return "svg";
    if (/\.(woff2?|ttf|otf|eot)$|font\//.test(path)) return "font";
    if (/\.(mp4|webm|ogv|mov|m4v)$|video\//.test(path)) return "video";
    if (/\.ico$|favicon/.test(path)) return "icon";

    return fallback;
}

function urlsFromSrcset(srcset, base) {
    return (srcset || "")
        .split(/,\s+(?=\S)/)
        .map((part) => part.trim().split(/\s+/)[0])
        .filter(Boolean)
        .map((url) => absoluteURL(url, base));
}

function urlsFromCSSValue(value, base) {
    return [...(value || "").matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/g)].map(([, , url]) =>
        absoluteURL(url, base),
    );
}

// root: the whole page, or one element and what's inside it.
function collectAssets(root = document) {
    const found = new Map();
    const whole = root === document;
    const within = (selector) => [
        ...(!whole && root.matches(selector) ? [root] : []),
        ...root.querySelectorAll(selector),
    ];

    const add = (url, kind, extra = {}) => {
        if (!url || url.startsWith("blob:") || /^about:|^javascript:/i.test(url)) return;
        if (url.startsWith("data:") && url.length < 60) return;

        const finalKind = kind === "image" || kind === "auto" ? guessKind(url, "image") : kind;
        const existing = found.get(url);

        if (existing) {
            existing.width ||= extra.width;
            existing.height ||= extra.height;
            return;
        }

        found.set(url, { url, kind: finalKind, ...extra });
    };

    for (const img of within("img")) {
        add(img.currentSrc || img.src, "image", {
            width: img.naturalWidth || undefined,
            height: img.naturalHeight || undefined,
            alt: img.alt,
        });
        urlsFromSrcset(img.getAttribute("srcset"), document.baseURI).forEach((url) =>
            add(url, "image"),
        );
    }

    within("picture source[srcset], img[data-src], img[data-srcset]").forEach((node) => {
        urlsFromSrcset(
            node.getAttribute("srcset") || node.dataset.srcset,
            document.baseURI,
        ).forEach((url) => add(url, "image"));
        if (node.dataset.src) add(absoluteURL(node.dataset.src), "image");
    });

    within("video").forEach((video) => {
        add(absoluteURL(video.currentSrc || video.getAttribute("src") || ""), "video", {
            width: video.videoWidth || undefined,
            height: video.videoHeight || undefined,
        });
        if (video.poster) add(absoluteURL(video.poster), "image");
        video
            .querySelectorAll("source[src]")
            .forEach((source) => add(absoluteURL(source.getAttribute("src")), "video"));
    });

    if (whole) {
        document
            .querySelectorAll(
                'link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="mask-icon"]',
            )
            .forEach((link) => add(absoluteURL(link.getAttribute("href")), "icon"));

        document
            .querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]')
            .forEach((meta) =>
                add(absoluteURL(meta.getAttribute("content")), "image", { note: "Share image" }),
            );
    }

    // Inline <svg> drawings.
    let svgIndex = 0;
    within("svg").forEach((svg) => {
        if (isDevStyleUI(svg) || svg.parentElement?.closest("svg")) return;
        if (svg.querySelectorAll("*").length < 1) return;

        const copy = svg.cloneNode(true);
        copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        const markup = copy.outerHTML;
        const box = svg.getBoundingClientRect();
        const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
        const base =
            (
                svg.getAttribute("aria-label") ||
                svg.id ||
                svg.getAttribute("class")?.split(" ")[0] ||
                "icon"
            )
                .replace(/[^\w-]+/g, "-")
                .slice(0, 40) || "icon";

        if (markup.length > 80) {
            add(url, "svg", {
                name: `${base}-${++svgIndex}.svg`,
                width: Math.round(box.width) || undefined,
                height: Math.round(box.height) || undefined,
                inline: true,
            });
        }
    });

    // CSS backgrounds (computed, so classes and stylesheets count).
    const elements = whole
        ? document.body
            ? document.body.getElementsByTagName("*")
            : []
        : [root, ...root.getElementsByTagName("*")];
    const limit = Math.min(elements.length, MAX_ELEMENTS_SCANNED);

    for (let i = 0; i < limit; i++) {
        const element = elements[i];
        if (isDevStyleUI(element)) continue;

        for (const pseudo of [null, "::before", "::after"]) {
            const style = getComputedStyle(element, pseudo);
            const value = style.backgroundImage;

            if (value && value !== "none" && value.includes("url(")) {
                urlsFromCSSValue(value).forEach((url) =>
                    add(url, "image", { note: "CSS background" }),
                );
            }

            const mask = style.maskImage || style.webkitMaskImage;
            if (mask && mask !== "none" && mask.includes("url(")) {
                urlsFromCSSValue(mask).forEach((url) => add(url, "auto"));
            }
        }
    }

    if (!whole) {
        return [...found.values()].map((asset, index) => ({
            ...asset,
            id: index,
            name: asset.name || fileNameFor(asset),
        }));
    }

    // Fonts from stylesheets we can read...
    for (const sheet of document.styleSheets) {
        let rules;
        try {
            rules = sheet.cssRules;
        } catch {
            continue;
        }

        const base = sheet.href || location.href;

        for (const rule of rules) {
            if (rule.type === CSSRule.FONT_FACE_RULE) {
                const family = rule.style.getPropertyValue("font-family").replace(/['"]/g, "");
                urlsFromCSSValue(rule.style.getPropertyValue("src"), base)
                    .filter(
                        (url) =>
                            (url && /\.(woff2?|ttf|otf)(\?|#|$)/i.test(url)) ||
                            url?.startsWith("data:font"),
                    )
                    .slice(0, 1)
                    .forEach((url) => add(url, "font", { family }));
            }
        }
    }

    // ...and every font or image the page actually downloaded,
    // including ones from stylesheets on other sites.
    for (const entry of performance.getEntriesByType("resource")) {
        const url = entry.name;
        if (/\.(woff2?|ttf|otf)(\?|#|$)/i.test(url)) add(url, "font");
        else if (
            entry.initiatorType === "css" &&
            /\.(png|jpe?g|gif|webp|avif|svg)(\?|#|$)/i.test(url)
        )
            add(url, "image", { note: "CSS" });
    }

    return [...found.values()].map((asset, index) => ({
        ...asset,
        id: index,
        name: asset.name || fileNameFor(asset),
    }));
}

const EXTENSIONS = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/avif": "avif",
    "image/svg+xml": "svg",
    "image/x-icon": "ico",
    "image/vnd.microsoft.icon": "ico",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "font/woff2": "woff2",
    "font/woff": "woff",
    "font/ttf": "ttf",
    "font/otf": "otf",
};

function fileNameFor(asset) {
    if (asset.url.startsWith("data:")) {
        const type = asset.url.slice(5).split(/[;,]/)[0];
        return `${asset.kind}-${Date.now().toString(36).slice(-4)}.${EXTENSIONS[type] || "bin"}`;
    }

    const path = new URL(asset.url).pathname;
    let name = decodeURIComponent(path.split("/").filter(Boolean).pop() || "file");

    name = name.replace(/[^\w.\-() ]+/g, "-").slice(-80);

    if (!/\.[a-z0-9]{2,5}$/i.test(name)) {
        name += { svg: ".svg", font: ".woff2", video: ".mp4", icon: ".ico" }[asset.kind] || ".png";
    }

    return name;
}

// ---------- reading files ----------

// base64ToBytes() is in fonts.js.

async function fetchHere(url) {
    if (url.startsWith("data:")) {
        const comma = url.indexOf(",");
        const meta = url.slice(5, comma);
        const data = url.slice(comma + 1);
        const bytes = /;base64/.test(meta)
            ? new Uint8Array(base64ToBytes(data))
            : new TextEncoder().encode(decodeURIComponent(data));
        return { bytes, type: meta.split(";")[0] };
    }

    const response = await fetch(url, { credentials: "same-origin", cache: "force-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return {
        bytes: new Uint8Array(await response.arrayBuffer()),
        type: response.headers.get("content-type") || "",
    };
}

function askBackground(message) {
    return new Promise((resolve) => {
        try {
            chrome.runtime.sendMessage(message, (response) => {
                resolve(
                    chrome.runtime.lastError
                        ? { ok: false, error: chrome.runtime.lastError.message }
                        : response,
                );
            });
        } catch (error) {
            resolve({ ok: false, error: error.message });
        }
    });
}

async function fetchAsset(asset) {
    try {
        return await fetchHere(asset.url);
    } catch {
        // Blocked by CORS or the page's CSP: the background can
        // read it with the "all sites" permission.
    }

    const response = await askBackground({ type: "DEVSTYLE_ASSET", url: asset.url });

    if (response?.needsPermission) {
        const error = new Error("permission");
        error.needsPermission = true;
        throw error;
    }

    if (!response?.ok) throw new Error(response?.error || "Download failed");

    return {
        bytes: new Uint8Array(base64ToBytes(response.data)),
        type: response.contentType || "",
    };
}

async function fetchWithPermission(asset) {
    try {
        return await fetchAsset(asset);
    } catch (error) {
        if (!error.needsPermission) throw error;

        setAssetsNote(
            "Allow DevStyle to download files from other sites in the window that just opened…",
        );
        const answer = await askBackground({ type: "DEVSTYLE_ASSET_PERMISSION" });

        if (!answer?.granted) {
            const denied = new Error("Not allowed to download files from other sites");
            denied.denied = true;
            throw denied;
        }

        setAssetsNote("");
        return fetchAsset(asset);
    }
}

// ---------- saving ----------

function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.style.display = "none";
    (document.body || document.documentElement).appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}

async function downloadAssets(assets, label = "assets") {
    if (!assets.length) return;

    const host = location.hostname.replace(/^www\./, "") || "page";
    const button = uiById("devstyle-assets-zip");

    if (assets.length === 1) {
        try {
            setAssetsNote(`Downloading ${assets[0].name}…`);
            const { bytes, type } = await fetchWithPermission(assets[0]);
            saveBlob(new Blob([bytes], { type }), assets[0].name);
            setAssetsNote(`Saved ${assets[0].name}`);
        } catch (error) {
            setAssetsNote(error.denied ? error.message : `Couldn't download ${assets[0].name}`);
        }
        return;
    }

    const files = [];
    const used = new Set();
    let failed = 0;
    let total = 0;
    let done = 0;

    if (button) button.disabled = true;

    const queue = [...assets];

    const worker = async () => {
        while (queue.length) {
            const asset = queue.shift();

            try {
                const { bytes } = await fetchWithPermission(asset);

                if (total + bytes.length > MAX_ZIP_BYTES) {
                    failed++;
                } else {
                    total += bytes.length;
                    let name = `${ASSET_KINDS[asset.kind]?.folder || "files"}/${asset.name}`;
                    for (let n = 2; used.has(name); n++) {
                        name = name.replace(/(\.\w+)?$/, (ext) => `-${n}${ext || ""}`);
                    }
                    used.add(name);
                    files.push({ name, bytes });
                }
            } catch (error) {
                failed++;
                if (error.denied) {
                    queue.length = 0;
                }
            }

            done++;
            setAssetsNote(`Downloading ${done} / ${assets.length}…`);
        }
    };

    await Promise.all([worker(), worker(), worker(), worker()]);

    if (files.length) {
        saveBlob(new Blob([makeZip(files)], { type: "application/zip" }), `${host}-${label}.zip`);
    }

    setAssetsNote(
        files.length
            ? `Saved ${host}-${label}.zip · ${files.length} file${files.length === 1 ? "" : "s"}, ${formatBytes(total)}${failed ? ` · ${failed} couldn't be downloaded` : ""}`
            : "None of these files could be downloaded",
    );

    if (button) button.disabled = false;
}

function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// ---------- ZIP (stored, no compression: images are already compressed) ----------

const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
    }
    return table;
})();

function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

function makeZip(files) {
    const encoder = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;

    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

    for (const { name, bytes } of files) {
        const nameBytes = encoder.encode(name);
        const crc = crc32(bytes);

        const local = new DataView(new ArrayBuffer(30));
        local.setUint32(0, 0x04034b50, true);
        local.setUint16(4, 20, true);
        local.setUint16(6, 0x0800, true); // UTF-8 names
        local.setUint16(8, 0, true);
        local.setUint16(10, time, true);
        local.setUint16(12, date, true);
        local.setUint32(14, crc, true);
        local.setUint32(18, bytes.length, true);
        local.setUint32(22, bytes.length, true);
        local.setUint16(26, nameBytes.length, true);
        local.setUint16(28, 0, true);

        parts.push(new Uint8Array(local.buffer), nameBytes, bytes);

        const entry = new DataView(new ArrayBuffer(46));
        entry.setUint32(0, 0x02014b50, true);
        entry.setUint16(4, 20, true);
        entry.setUint16(6, 20, true);
        entry.setUint16(8, 0x0800, true);
        entry.setUint16(10, 0, true);
        entry.setUint16(12, time, true);
        entry.setUint16(14, date, true);
        entry.setUint32(16, crc, true);
        entry.setUint32(20, bytes.length, true);
        entry.setUint32(24, bytes.length, true);
        entry.setUint16(28, nameBytes.length, true);
        entry.setUint32(42, offset, true);

        central.push(new Uint8Array(entry.buffer), nameBytes);

        offset += 30 + nameBytes.length + bytes.length;
    }

    const centralSize = central.reduce((n, part) => n + part.length, 0);

    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);

    return new Blob([...parts, ...central, new Uint8Array(end.buffer)]);
}

// ---------- dialog ----------

// Progress goes to the assets dialog when it's open, otherwise
// to the Export tab and the panel's status line.
function setAssetsNote(text) {
    const note = uiById("devstyle-assets-note");

    if (note) {
        note.textContent = text;
        return;
    }

    setExportNote(text);
    if (text) setStatus(text, 4000);
}

function visibleAssets() {
    return assetFilter === "all"
        ? assetList
        : assetList.filter((asset) => asset.kind === assetFilter);
}

function openAssetsDialog() {
    closeAssetsDialog();

    pageAssetsCache = null;
    assetList = getPageAssets();
    assetSelection.clear();
    assetFilter = "all";

    const dialog = document.createElement("div");
    dialog.id = "devstyle-assets";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-label", "Page assets");

    dialog.innerHTML = `
        <div class="devstyle-assets-window">
            <header class="devstyle-assets-header">
                <div>
                    <strong>Page assets</strong>
                    <span id="devstyle-assets-count"></span>
                </div>
                <button type="button" class="devstyle-header-button" id="devstyle-assets-close" title="Close (Esc)" aria-label="Close">${icon("close")}</button>
            </header>
            <div class="devstyle-assets-filters" id="devstyle-assets-filters" role="tablist"></div>
            <div class="devstyle-assets-grid" id="devstyle-assets-grid"></div>
            <footer class="devstyle-assets-footer">
                <label class="devstyle-assets-check"><input type="checkbox" id="devstyle-assets-all"> Select all</label>
                <span class="devstyle-assets-note" id="devstyle-assets-note" role="status"></span>
                <button type="button" class="devstyle-copy-secondary" id="devstyle-assets-selected" disabled>Download selected</button>
                <button type="button" class="devstyle-mini-primary" id="devstyle-assets-zip">${icon("download", 14)}<span>Download all (ZIP)</span></button>
            </footer>
        </div>
    `;

    mountUI(dialog);

    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) closeAssetsDialog();
    });
    dialog.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeAssetsDialog();
    });
    dialog.addEventListener("wheel", (event) => event.stopPropagation(), { passive: true });

    uiById("devstyle-assets-close").addEventListener("click", closeAssetsDialog);
    uiById("devstyle-assets-zip").addEventListener("click", () => downloadAssets(visibleAssets()));
    uiById("devstyle-assets-selected").addEventListener("click", () =>
        downloadAssets(assetList.filter((asset) => assetSelection.has(asset.id))),
    );
    uiById("devstyle-assets-all").addEventListener("change", (event) => {
        for (const asset of visibleAssets()) {
            if (event.target.checked) assetSelection.add(asset.id);
            else assetSelection.delete(asset.id);
        }
        renderAssetsGrid();
    });

    renderAssetFilters();
    renderAssetsGrid();

    uiById("devstyle-assets-close").focus();
}

function closeAssetsDialog() {
    uiById("devstyle-assets")?.remove();
}

function renderAssetFilters() {
    const counts = { all: assetList.length };
    for (const asset of assetList) counts[asset.kind] = (counts[asset.kind] || 0) + 1;

    const filters = uiById("devstyle-assets-filters");

    filters.innerHTML = [
        ["all", "All"],
        ...Object.entries(ASSET_KINDS).map(([kind, { label }]) => [kind, label]),
    ]
        .filter(([kind]) => counts[kind])
        .map(
            ([kind, label]) =>
                `<button type="button" role="tab" data-asset-filter="${kind}" class="${assetFilter === kind ? "is-active" : ""}">${label}<span>${counts[kind]}</span></button>`,
        )
        .join("");

    filters.querySelectorAll("[data-asset-filter]").forEach((button) => {
        button.addEventListener("click", () => {
            assetFilter = button.dataset.assetFilter;
            renderAssetFilters();
            renderAssetsGrid();
        });
    });

    uiById("devstyle-assets-count").textContent = `${assetList.length} found on this page`;
}

function renderAssetsGrid() {
    const grid = uiById("devstyle-assets-grid");
    const assets = visibleAssets();

    if (!assets.length) {
        grid.innerHTML = `<div class="devstyle-assets-empty">No assets found on this page.</div>`;
    } else {
        grid.innerHTML = assets
            .map((asset) => {
                const preview =
                    asset.kind === "font"
                        ? `<span class="devstyle-asset-font">Aa</span>`
                        : asset.kind === "video"
                          ? `<span class="devstyle-asset-video">${icon("play", 22)}</span>`
                          : `<img src="${escapeAttribute(asset.url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
                const size =
                    asset.width && asset.height
                        ? `${asset.width}×${asset.height}`
                        : asset.family || asset.note || "";

                return `
                    <div class="devstyle-asset ${assetSelection.has(asset.id) ? "is-selected" : ""}" data-asset-id="${asset.id}">
                        <label class="devstyle-asset-preview" title="${escapeAttribute(asset.url.startsWith("data:") ? asset.name : asset.url)}">
                            <input type="checkbox" data-asset-check="${asset.id}" ${assetSelection.has(asset.id) ? "checked" : ""}>
                            ${preview}
                        </label>
                        <div class="devstyle-asset-info">
                            <span class="devstyle-asset-name">${escapeHTML(asset.name)}</span>
                            <span class="devstyle-asset-meta">${escapeHTML(ASSET_KINDS[asset.kind]?.label.replace(/s$/, "") || "File")}${size ? ` · ${escapeHTML(size)}` : ""}</span>
                        </div>
                        <button type="button" class="devstyle-asset-download" data-asset-download="${asset.id}" title="Download">${icon("download", 14)}</button>
                    </div>
                `;
            })
            .join("");
    }

    grid.querySelectorAll("img").forEach((img) => {
        img.addEventListener(
            "error",
            () =>
                img.replaceWith(
                    Object.assign(document.createElement("span"), {
                        className: "devstyle-asset-broken",
                        textContent: "No preview",
                    }),
                ),
            { once: true },
        );
    });

    grid.querySelectorAll("[data-asset-check]").forEach((box) => {
        box.addEventListener("change", () => {
            const id = Number(box.dataset.assetCheck);
            if (box.checked) assetSelection.add(id);
            else assetSelection.delete(id);
            box.closest(".devstyle-asset").classList.toggle("is-selected", box.checked);
            updateAssetButtons();
        });
    });

    grid.querySelectorAll("[data-asset-download]").forEach((button) => {
        button.addEventListener("click", () => {
            const asset = assetList.find((a) => a.id === Number(button.dataset.assetDownload));
            downloadAssets([asset]);
        });
    });

    updateAssetButtons();
}

function updateAssetButtons() {
    const selected = uiById("devstyle-assets-selected");
    const zip = uiById("devstyle-assets-zip");
    const all = uiById("devstyle-assets-all");
    const visible = visibleAssets();

    if (selected) {
        selected.disabled = assetSelection.size === 0;
        selected.textContent = assetSelection.size
            ? `Download selected (${assetSelection.size})`
            : "Download selected";
    }

    if (zip) {
        zip.disabled = visible.length === 0;
        zip.querySelector("span").textContent =
            assetFilter === "all" ? `Download all (ZIP)` : `Download ${visible.length} (ZIP)`;
    }

    if (all) {
        all.checked = visible.length > 0 && visible.every((asset) => assetSelection.has(asset.id));
    }
}
