const inspectButton = document.getElementById("inspectBtn");

const popupMessage = document.getElementById("popupMessage");

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

function showMessage(text) {
    popupMessage.textContent = text;
    popupMessage.hidden = false;
}

// ---------- Shortcut labels for this platform ----------

document.querySelector('[data-shortcut="start"]').innerHTML = isMac
    ? "<kbd>⌘</kbd><kbd>⇧</kbd><kbd>E</kbd>"
    : "<kbd>Ctrl</kbd><kbd>Shift</kbd><kbd>E</kbd>";

if (isMac) {
    document.querySelectorAll('[data-mod="ctrl"]').forEach((kbd) => (kbd.textContent = "⌘"));
    document.querySelectorAll('[data-mod="alt"]').forEach((kbd) => (kbd.textContent = "⌥"));
}

// ---------- Theme (shared with the in-page panel) ----------

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

let theme = "auto";

function applyTheme() {
    const resolved = theme === "auto" ? (darkQuery.matches ? "dark" : "light") : theme;

    document.documentElement.dataset.theme = resolved;

    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme));
    });
}

chrome.storage.local.get("devstyle:theme").then((stored) => {
    theme = stored["devstyle:theme"] || "auto";
    applyTheme();
});

document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.addEventListener("click", () => {
        theme = button.dataset.themeChoice;
        chrome.storage.local.set({ "devstyle:theme": theme });
        applyTheme();
    });
});

darkQuery.addEventListener("change", applyTheme);

applyTheme();

// ---------- Start ----------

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
