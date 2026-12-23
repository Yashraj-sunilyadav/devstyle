const inspectButton = document.getElementById("inspectBtn");

const popupMessage = document.getElementById("popupMessage");

const themeButton = document.getElementById("themeBtn");

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

function showMessage(text) {
    popupMessage.textContent = text;
    popupMessage.hidden = false;
}

// ---------- Icons (same line set as the panel) ----------

const ICONS = {
    move: '<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>',
    pick: '<path d="m4 4 7 16 2.5-6.5L20 11 4 4Z"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    measure: '<path d="M2 12h20M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3M2 6v12M22 6v12"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/>',
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    dark: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
};

function svg(name, size = 15) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

document.querySelectorAll("[data-icon]").forEach((node) => {
    node.innerHTML = svg(node.dataset.icon);
});

// ---------- Shortcut keys for this platform ----------

const startKeys = isMac
    ? "<kbd>⌘</kbd><span>+</span><kbd>⇧</kbd><span>+</span><kbd>E</kbd>"
    : "<kbd>Ctrl</kbd><span>+</span><kbd>Shift</kbd><span>+</span><kbd>E</kbd>";

document
    .querySelectorAll('[data-shortcut="start"]')
    .forEach((node) => (node.innerHTML = startKeys));

if (isMac) {
    document.querySelectorAll('[data-mod="ctrl"]').forEach((kbd) => (kbd.textContent = "⌘"));
    document.querySelectorAll('[data-mod="alt"]').forEach((kbd) => (kbd.textContent = "⌥"));
}

// ---------- Theme: Auto → Light → Dark, shared with the panel ----------

const THEME_ORDER = ["auto", "light", "dark"];

const THEME_LABELS = {
    auto: "Theme: match system",
    light: "Theme: light",
    dark: "Theme: dark",
};

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

let theme = "auto";

function applyTheme() {
    const resolved = theme === "auto" ? (darkQuery.matches ? "dark" : "light") : theme;

    document.documentElement.dataset.theme = resolved;

    themeButton.innerHTML = svg(theme);
    themeButton.title = THEME_LABELS[theme];
    themeButton.setAttribute("aria-label", `${THEME_LABELS[theme]}. Click to change.`);
}

themeButton.addEventListener("click", () => {
    theme = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];

    chrome.storage.local.set({ "devstyle:theme": theme });

    applyTheme();
});

chrome.storage.local.get("devstyle:theme").then((stored) => {
    if (THEME_ORDER.includes(stored["devstyle:theme"])) {
        theme = stored["devstyle:theme"];
    }

    applyTheme();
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

// The version badge follows the manifest: "V2.7".
const versionBadge = document.getElementById("version");

if (versionBadge) {
    const [major, minor] = chrome.runtime.getManifest().version.split(".");
    versionBadge.textContent = `V${major}.${minor}`;
}
