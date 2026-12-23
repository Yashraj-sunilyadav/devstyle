// DevStyle is injected only when you use it (toolbar button or
// Ctrl+Shift+E), instead of running on every page you open.
// Both entry points grant the activeTab permission for that tab.

// Pages where Chrome never lets extensions run scripts.
const RESTRICTED_URL =
    /^(chrome|chrome-extension|chrome-search|chrome-untrusted|edge|about|devtools|view-source):|^https:\/\/(chrome\.google\.com\/webstore|chromewebstore\.google\.com)/i;

function explainFailure(url, error) {
    if (url && RESTRICTED_URL.test(url)) {
        return "Chrome doesn't let extensions run on this page. Try it on a normal website.";
    }

    if (url && url.startsWith("file:")) {
        return 'To use DevStyle on local files, turn on "Allow access to file URLs" for DevStyle in chrome://extensions.';
    }

    return `DevStyle couldn't start on this page. ${error?.message || ""}`.trim();
}

async function startDevStyle(tabId) {
    // content.js ignores a second injection, so this is safe to
    // call every time.
    await chrome.scripting.executeScript({
        target: { tabId },
        files: ["content.js"],
    });

    await chrome.tabs.sendMessage(tabId, { type: "START_INSPECT" });
}

// Exposed for the end-to-end tests.
self.devstyleStart = startDevStyle;

async function flashBadge(tabId, title) {
    try {
        await chrome.action.setBadgeBackgroundColor({ tabId, color: "#dc2626" });
        await chrome.action.setBadgeText({ tabId, text: "!" });
        await chrome.action.setTitle({ tabId, title });

        setTimeout(() => {
            chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {});
            chrome.action.setTitle({ tabId, title: "DevStyle" }).catch(() => {});
        }, 4000);
    } catch {
        // The tab may have closed.
    }
}

chrome.commands.onCommand.addListener(async (command, tab) => {
    if (command !== "start-inspector") {
        return;
    }

    if (!tab?.id) {
        [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    }

    if (!tab?.id) {
        return;
    }

    try {
        await startDevStyle(tab.id);
    } catch (error) {
        // No popup is open for a keyboard shortcut, so show the
        // reason on the toolbar icon instead.
        flashBadge(tab.id, explainFailure(tab.url, error));
    }
});

// =====================================================
// GOOGLE FONTS
//
// Many sites (GitHub, for example) have a Content-Security-Policy
// that blocks fonts from other origins, so a <link> to Google
// Fonts fails there and fills the console with errors. Instead,
// the extension downloads the font files itself and the content
// script adds them with the FontFace API, which takes the bytes
// directly and is not subject to the page's font-src policy.
// =====================================================

// Subsets worth downloading when Google splits a font into many
// files (CJK fonts can have 100+). Others are skipped unless the
// font has only a few files in total.
const USEFUL_SUBSETS = new Set(["latin", "latin-ext", "devanagari"]);

const MAX_FONT_FILES = 12;

const fontRequests = new Map();

// Exposed for the end-to-end tests.
self.devstyleClearFontCache = () => fontRequests.clear();

function fontFetch(url) {
    // Tests replace this to avoid the network.
    return (self.devstyleFetch || fetch)(url);
}

function parseFontFaces(css) {
    const faces = [];
    const pattern = /(?:\/\*\s*([\w[\]-]+)\s*\*\/\s*)?@font-face\s*\{([^}]*)\}/g;

    for (const [, subset, body] of css.matchAll(pattern)) {
        const read = (name) => body.match(new RegExp(`${name}\\s*:\\s*([^;]+);`))?.[1].trim();
        const src = body.match(/url\(([^)]+)\)/)?.[1].replace(/['"]/g, "");

        if (!src) continue;

        faces.push({
            subset: subset || "",
            family: (read("font-family") || "").replace(/['"]/g, ""),
            style: read("font-style") || "normal",
            weight: read("font-weight") || "400",
            unicodeRange: read("unicode-range") || "U+0-10FFFF",
            src,
        });
    }

    if (faces.length <= 6) {
        return faces;
    }

    const useful = faces.filter((face) => USEFUL_SUBSETS.has(face.subset));

    return (useful.length ? useful : faces).slice(0, MAX_FONT_FILES);
}

function toBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = "";

    for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }

    return btoa(binary);
}

async function downloadGoogleFont(cssUrl) {
    if (!/^https:\/\/fonts\.googleapis\.com\/css2\?/.test(cssUrl)) {
        throw new Error("Not a Google Fonts URL");
    }

    const response = await fontFetch(cssUrl);

    if (!response.ok) {
        throw new Error(`Google Fonts answered ${response.status}`);
    }

    const faces = parseFontFaces(await response.text());

    return Promise.all(
        faces.map(async ({ src, subset, ...face }) => {
            if (!/^https:\/\/fonts\.gstatic\.com\//.test(src)) {
                throw new Error("Unexpected font file host");
            }

            const file = await fontFetch(src);

            if (!file.ok) {
                throw new Error(`Font file answered ${file.status}`);
            }

            return { ...face, data: toBase64(await file.arrayBuffer()) };
        }),
    );
}

function getGoogleFont(cssUrl) {
    if (!fontRequests.has(cssUrl)) {
        const request = downloadGoogleFont(cssUrl);

        fontRequests.set(cssUrl, request);

        // Don't keep failures: the network may come back.
        request.catch(() => fontRequests.delete(cssUrl));
    }

    return fontRequests.get(cssUrl);
}

// The popup asks the background to start DevStyle so both
// entry points share the same code.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === "DEVSTYLE_FONT") {
        getGoogleFont(message.url)
            .then((faces) => sendResponse({ ok: true, faces }))
            .catch((error) => sendResponse({ ok: false, error: error.message }));

        return true;
    }

    if (message?.type === "DEVSTYLE_ASSET") {
        fetchAssetFile(message.url)
            .then(sendResponse)
            .catch((error) => sendResponse({ ok: false, error: error.message }));

        return true;
    }

    if (message?.type === "DEVSTYLE_CAPTURE") {
        // activeTab (granted when DevStyle was started on this tab)
        // allows capturing what's visible.
        chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: "png" }, (dataUrl) => {
            sendResponse(
                chrome.runtime.lastError
                    ? { ok: false, error: chrome.runtime.lastError.message }
                    : { ok: true, dataUrl },
            );
        });

        return true;
    }

    if (message?.type === "DEVSTYLE_ASSET_PERMISSION") {
        askForAllSites().then((granted) => sendResponse({ granted }));

        return true;
    }

    if (message?.type !== "DEVSTYLE_START") {
        return false;
    }

    startDevStyle(message.tabId)
        .then(() => sendResponse({ ok: true }))
        .catch((error) => sendResponse({ ok: false, message: explainFailure(message.url, error) }));

    return true;
});

// =====================================================
// PAGE ASSETS
//
// The asset downloader reads files on other sites through here.
// That needs the optional "all sites" permission, which Chrome
// only lets an extension page ask for, so a small window opens
// with an Allow button the first time.
// =====================================================

const ALL_SITES = { origins: ["<all_urls>"] };

const MAX_ASSET_BYTES = 100 * 1024 * 1024;

async function fetchAssetFile(url) {
    if (!/^https?:\/\//.test(url)) {
        return { ok: false, error: "Only web addresses can be downloaded" };
    }

    if (!(await chrome.permissions.contains(ALL_SITES))) {
        return { ok: false, needsPermission: true };
    }

    const response = await (self.devstyleFetch || fetch)(url, { credentials: "omit" });

    if (!response.ok) {
        return { ok: false, error: `HTTP ${response.status}` };
    }

    const buffer = await response.arrayBuffer();

    if (buffer.byteLength > MAX_ASSET_BYTES) {
        return { ok: false, error: "File is too large" };
    }

    return {
        ok: true,
        data: toBase64(buffer),
        contentType: response.headers.get("content-type") || "",
    };
}

let permissionWindow = null;

async function askForAllSites() {
    if (await chrome.permissions.contains(ALL_SITES)) {
        return true;
    }

    if (!permissionWindow) {
        permissionWindow = new Promise((resolve) => {
            chrome.windows.create(
                { url: "permission.html", type: "popup", width: 440, height: 400, focused: true },
                (win) => {
                    const finish = (granted) => {
                        chrome.windows.onRemoved.removeListener(onClosed);
                        chrome.runtime.onMessage.removeListener(onAnswer);
                        permissionWindow = null;
                        resolve(granted);
                    };
                    const onClosed = async (id) => {
                        if (id === win?.id) finish(await chrome.permissions.contains(ALL_SITES));
                    };
                    const onAnswer = (message) => {
                        if (message?.type === "DEVSTYLE_PERMISSION_ANSWER")
                            finish(Boolean(message.granted));
                    };
                    chrome.windows.onRemoved.addListener(onClosed);
                    chrome.runtime.onMessage.addListener(onAnswer);
                },
            );
        });
    }

    return permissionWindow;
}
