// Chrome only lets an extension page ask for optional permissions,
// after a click. The background opened this window and waits for
// the answer.
const answer = async (granted) => {
    await chrome.runtime.sendMessage({ type: "DEVSTYLE_PERMISSION_ANSWER", granted });
    window.close();
};

document.getElementById("allow").addEventListener("click", async () => {
    let granted = false;

    try {
        granted = await chrome.permissions.request({ origins: ["<all_urls>"] });
    } catch {
        granted = false;
    }

    answer(granted);
});

document.getElementById("cancel").addEventListener("click", () => answer(false));
