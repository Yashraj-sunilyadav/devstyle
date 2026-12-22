// =====================================================
// THEME (auto / light / dark)
// "auto" follows the system setting. The choice is saved
// and shared with the popup.
// =====================================================

const THEME_ORDER = ["auto", "light", "dark"];

const THEME_ICONS = { auto: "auto", light: "sun", dark: "moon" };

const THEME_LABELS = { auto: "Theme: match system", light: "Theme: light", dark: "Theme: dark" };

let themePreference = "auto";

const systemDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function resolveTheme() {
    if (themePreference === "auto") {
        return systemDarkQuery.matches ? "dark" : "light";
    }

    return themePreference;
}

function applyTheme() {
    if (uiHost) {
        uiHost.setAttribute("data-theme", resolveTheme());
    }

    const button = uiById("devstyle-theme");

    if (button) {
        button.innerHTML = icon(THEME_ICONS[themePreference]);
        button.title = THEME_LABELS[themePreference];
        button.setAttribute("aria-label", THEME_LABELS[themePreference]);
    }
}

async function loadThemePreference() {
    try {
        const stored = await chrome.storage.local.get("devstyle:theme");

        if (THEME_ORDER.includes(stored["devstyle:theme"])) {
            themePreference = stored["devstyle:theme"];
        }
    } catch {
        // Keep "auto".
    }

    applyTheme();
}

function cycleTheme() {
    themePreference = THEME_ORDER[(THEME_ORDER.indexOf(themePreference) + 1) % THEME_ORDER.length];

    chrome.storage.local.set({ "devstyle:theme": themePreference }).catch(() => {});

    applyTheme();

    setStatus(THEME_LABELS[themePreference]);
}

systemDarkQuery.addEventListener("change", applyTheme);

// The popup can change the theme while a panel is open.
chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes["devstyle:theme"]) {
        themePreference = changes["devstyle:theme"].newValue || "auto";
        applyTheme();
    }
});
