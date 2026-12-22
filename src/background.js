// Starts the inspector in a tab. Used by the keyboard shortcut and exposed on
// self so the popup and tests share the same entry point.
async function startDevStyle(tabId) {
    await chrome.tabs.sendMessage(tabId, { type: "START_INSPECT" });
}

self.devstyleStart = startDevStyle;

chrome.commands.onCommand.addListener(async (command) => {
    if (command !== "start-inspector") {
        return;
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab || !tab.id) {
        return;
    }

    try {
        await startDevStyle(tab.id);
    } catch (error) {
        console.error("DevStyle shortcut error:", error);
    }
});
