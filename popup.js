const inspectButton = document.getElementById("inspectBtn");

const popupMessage = document.getElementById("popupMessage");

function showMessage(text) {
    popupMessage.textContent = text;
    popupMessage.hidden = false;
}

inspectButton.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
    });

    if (!tab || !tab.id) {
        showMessage("No active tab found.");
        return;
    }

    inspectButton.disabled = true;

    const result = await chrome.runtime.sendMessage({
        type: "DEVSTYLE_START",
        tabId: tab.id,
        url: tab.url,
    });

    if (result?.ok) {
        window.close();
        return;
    }

    inspectButton.disabled = false;

    showMessage(result?.message || "DevStyle couldn't start on this page.");
});
