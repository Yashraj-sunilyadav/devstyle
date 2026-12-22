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

// The popup asks the background to start DevStyle so both
// entry points share the same code.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type !== "DEVSTYLE_START") {
        return false;
    }

    startDevStyle(message.tabId)
        .then(() => sendResponse({ ok: true }))
        .catch((error) => sendResponse({ ok: false, message: explainFailure(message.url, error) }));

    return true;
});
