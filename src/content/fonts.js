// =====================================================
// FONT PICKER
//
// Searchable font list for Font Family:
// - fonts this page already uses
// - a curated list of popular Google Fonts (loaded on demand)
// - common system fonts
// Each name is previewed in its own font. Picking a Google
// Font loads it into the page, and Copy CSS adds its
// @import line.
// =====================================================

// "Name|category|weights"
// weights: "a..b" = variable font range, "w;w;w" = static weights,
// "" = regular (400) only. Only weights Google Fonts serves are
// listed, because asking for a missing weight makes the request fail.
const GOOGLE_FONTS_SOURCE = `
Inter|sans|100..900
Roboto|sans|100..900
Open Sans|sans|300..800
Poppins|sans|100;200;300;400;500;600;700;800;900
Montserrat|sans|100..900
Lato|sans|100;300;400;700;900
Raleway|sans|100..900
Nunito|sans|200..1000
Work Sans|sans|100..900
DM Sans|sans|100..1000
Manrope|sans|200..800
Plus Jakarta Sans|sans|200..800
Outfit|sans|100..900
Rubik|sans|300..900
Mulish|sans|200..1000
Figtree|sans|300..900
Urbanist|sans|100..900
Lexend|sans|100..900
Sora|sans|100..800
Space Grotesk|sans|300..700
Karla|sans|200..800
Source Sans 3|sans|200..900
Noto Sans|sans|100..900
Heebo|sans|100..900
Archivo|sans|100..900
Libre Franklin|sans|100..900
Josefin Sans|sans|100..700
Quicksand|sans|300..700
Cabin|sans|400..700
Exo 2|sans|100..900
Assistant|sans|200..800
IBM Plex Sans|sans|100;200;300;400;500;600;700
Ubuntu|sans|300;400;500;700
PT Sans|sans|400;700
Barlow|sans|100;200;300;400;500;600;700;800;900
Titillium Web|sans|200;300;400;600;700;900
Mukta|sans|200;300;400;500;600;700;800
Hind|sans|300;400;500;600;700
Kanit|sans|100;200;300;400;500;600;700;800;900
Oswald|display|200..700
Bebas Neue|display|
Anton|display|
Teko|display|300..700
Righteous|display|
Comfortaa|display|300..700
Abril Fatface|display|
Lobster|display|
Cinzel|display|400..900
Playfair Display|serif|400..900
Lora|serif|400..700
Merriweather|serif|300;400;700;900
Roboto Slab|serif|100..900
EB Garamond|serif|400..800
Libre Baskerville|serif|400;700
Crimson Text|serif|400;600;700
Cormorant Garamond|serif|300;400;500;600;700
Source Serif 4|serif|200..900
Noto Serif|serif|100..900
Bitter|serif|100..900
Fraunces|serif|100..900
Alegreya|serif|400..900
Domine|serif|400..700
Arvo|serif|400;700
Zilla Slab|serif|300;400;500;600;700
IBM Plex Serif|serif|100;200;300;400;500;600;700
JetBrains Mono|mono|100..800
Fira Code|mono|300..700
Roboto Mono|mono|100..700
Source Code Pro|mono|200..900
Inconsolata|mono|200..900
Space Mono|mono|400;700
IBM Plex Mono|mono|100;200;300;400;500;600;700
Dancing Script|handwriting|400..700
Caveat|handwriting|400..700
Pacifico|handwriting|
Satisfy|handwriting|
Great Vibes|handwriting|
Permanent Marker|handwriting|
Indie Flower|handwriting|
Shadows Into Light|handwriting|
`;

const GOOGLE_FONTS = GOOGLE_FONTS_SOURCE.trim()
    .split("\n")
    .map((line) => {
        const [name, category, weights] = line.split("|");
        return { name, category, weights };
    });

const GOOGLE_FONT_BY_NAME = new Map(GOOGLE_FONTS.map((font) => [font.name.toLowerCase(), font]));

const SYSTEM_FONTS = [
    ["system-ui", "sans"],
    ["Arial", "sans"],
    ["Helvetica", "sans"],
    ["Verdana", "sans"],
    ["Tahoma", "sans"],
    ["Trebuchet MS", "sans"],
    ["Segoe UI", "sans"],
    ["Georgia", "serif"],
    ["Times New Roman", "serif"],
    ["Courier New", "mono"],
    ["ui-monospace", "mono"],
    ["sans-serif", "sans"],
    ["serif", "serif"],
    ["monospace", "mono"],
];

const FONT_CATEGORY_LABEL = {
    sans: "Sans",
    serif: "Serif",
    mono: "Mono",
    display: "Display",
    handwriting: "Script",
};

const FONT_FALLBACK = {
    sans: "sans-serif",
    serif: "serif",
    mono: "monospace",
    display: "sans-serif",
    handwriting: "cursive",
};

const GENERIC_FAMILIES = new Set([
    "serif",
    "sans-serif",
    "monospace",
    "cursive",
    "fantasy",
    "system-ui",
    "ui-monospace",
    "ui-serif",
    "ui-sans-serif",
]);

const loadedFontLinks = new Map();

let fontPreviewLoaded = false;

// =====================================================
// GOOGLE FONTS URLS + LOADING
// =====================================================

function googleFontFamilyParam(font) {
    const family = font.name.replace(/ /g, "+");

    if (!font.weights) {
        return family;
    }

    return `${family}:wght@${font.weights}`;
}

function googleFontUrl(fonts) {
    const families = fonts.map((font) => `family=${googleFontFamilyParam(font)}`).join("&");

    return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

function getGoogleFont(name) {
    return GOOGLE_FONT_BY_NAME.get(String(name).trim().toLowerCase()) || null;
}

// First family in a font-family value: '"Inter", sans-serif' -> 'Inter'
function getPrimaryFamily(value) {
    return String(value || "")
        .split(",")[0]
        .trim()
        .replace(/^["']|["']$/g, "");
}

function formatFontFamily(name, category) {
    const quoted = GENERIC_FAMILIES.has(name) ? name : `"${name}"`;
    const fallback = FONT_FALLBACK[category];

    return fallback && fallback !== name ? `${quoted}, ${fallback}` : quoted;
}

// Fonts must be loaded into the page document (not the shadow
// root) so that page elements can use them.
function ensureGoogleFontLoaded(font) {
    if (loadedFontLinks.has(font.name)) {
        return loadedFontLinks.get(font.name);
    }

    const promise = (async () => {
        if (await addFontStylesheet(googleFontUrl([font]), font.name)) {
            return true;
        }

        // If the weight list is ever out of date, Google rejects the
        // whole request; fall back to the regular weight.
        if (font.weights) {
            return addFontStylesheet(googleFontUrl([{ ...font, weights: "" }]), font.name);
        }

        return false;
    })();

    loadedFontLinks.set(font.name, promise);

    return promise;
}

function addFontStylesheet(href, name) {
    return new Promise((resolve) => {
        const link = document.createElement("link");

        link.rel = "stylesheet";
        link.href = href;
        link.dataset.devstyleFont = name;

        link.addEventListener("load", () => resolve(true), { once: true });
        link.addEventListener(
            "error",
            () => {
                link.remove();
                resolve(false);
            },
            { once: true },
        );

        (document.head || document.documentElement).appendChild(link);
    });
}

// One small request that previews every name in the list: the
// `text=` parameter limits each font to the letters it needs.
function loadFontPreviews() {
    if (fontPreviewLoaded) {
        return;
    }

    fontPreviewLoaded = true;

    const letters = [...new Set(GOOGLE_FONTS.map((font) => font.name).join(""))].join("");

    const families = GOOGLE_FONTS.map((font) => `family=${font.name.replace(/ /g, "+")}`).join("&");

    const link = document.createElement("link");

    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${families}&text=${encodeURIComponent(letters)}&display=swap`;
    link.dataset.devstyleFont = "preview";

    (document.head || document.documentElement).appendChild(link);
}

// After saved changes are re-applied, load any Google Fonts they use.
function loadFontsForValues(values) {
    for (const value of values) {
        const font = getGoogleFont(getPrimaryFamily(value));

        if (font) {
            ensureGoogleFontLoaded(font);
        }
    }
}

// Google Fonts used by these elements' changed font-family values.
function getGoogleFontsInChanges(elements) {
    const fonts = new Map();

    for (const element of elements) {
        for (const { prop, value } of getChangedProperties(element)) {
            if (prop !== "font-family" || !value) continue;

            const font = getGoogleFont(getPrimaryFamily(value));

            if (font) fonts.set(font.name, font);
        }
    }

    return [...fonts.values()];
}

// =====================================================
// FONTS USED ON THIS PAGE
// =====================================================

function getPageFonts() {
    const counts = new Map();
    const elements = document.body ? document.body.querySelectorAll("*") : [];

    let scanned = 0;

    for (const node of elements) {
        if (scanned++ >= 2000) break;
        if (isDevStyleUI(node) || !hasOwnText(node)) continue;

        const family = getPrimaryFamily(getComputedStyle(node).fontFamily);

        if (family) counts.set(family, (counts.get(family) || 0) + 1);
    }

    return [...counts].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}

// =====================================================
// RENDER
// =====================================================

function renderFontField(element, property, value) {
    const current = getPrimaryFamily(value);

    return `
        <div class="devstyle-field devstyle-font-field"
            data-property-name="font family typeface google fonts">
            <label for="devstyle-font-search">${property.label}</label>

            <div class="devstyle-font-picker">
                <input id="devstyle-font-search" type="text" autocomplete="off" spellcheck="false"
                    role="combobox" aria-expanded="false" aria-controls="devstyle-font-list"
                    aria-autocomplete="list" placeholder="Search fonts…"
                    value="${escapeAttribute(current)}" data-current-font="${escapeAttribute(current)}">

                <div id="devstyle-font-list" class="devstyle-font-list" role="listbox" hidden></div>
            </div>

            <div class="devstyle-font-actions" id="devstyle-font-actions"></div>
            <div class="devstyle-font-warning" id="devstyle-font-warning" hidden></div>
        </div>
    `;
}

// =====================================================
// SETUP
// =====================================================

function setupFontPicker(element) {
    const input = uiById("devstyle-font-search");
    const list = uiById("devstyle-font-list");

    if (!input || !list) {
        return;
    }

    let pageFonts = null;
    let options = [];
    let activeIndex = -1;

    const open = () => {
        // Give the list room inside the panel's scroll area.
        if (list.hidden) {
            input.closest(".devstyle-field")?.scrollIntoView({ block: "start" });
        }

        loadFontPreviews();
        pageFonts ??= getPageFonts();
        render();
        list.hidden = false;
        input.setAttribute("aria-expanded", "true");
    };

    const close = () => {
        list.hidden = true;
        input.setAttribute("aria-expanded", "false");
        activeIndex = -1;
    };

    const buildOptions = (query) => {
        const q = query.trim().toLowerCase();
        const seen = new Set();
        const result = [];

        const add = (name, category, group) => {
            const key = name.toLowerCase();
            if (seen.has(key)) return;
            if (
                q &&
                !key.includes(q) &&
                !FONT_CATEGORY_LABEL[category]?.toLowerCase().includes(q)
            ) {
                return;
            }
            seen.add(key);
            result.push({ name, category, group, google: Boolean(getGoogleFont(name)) });
        };

        for (const name of pageFonts) {
            add(name, getGoogleFont(name)?.category || "", "On this page");
        }

        for (const font of GOOGLE_FONTS) {
            add(font.name, font.category, "Google Fonts");
        }

        for (const [name, category] of SYSTEM_FONTS) {
            add(name, category, "System");
        }

        // Anything typed can still be used as a font name.
        const typed = query.trim();

        if (typed && !seen.has(typed.toLowerCase())) {
            result.push({
                name: typed,
                category: "",
                group: "Custom",
                google: false,
                custom: true,
            });
        }

        return result;
    };

    const render = () => {
        const query = input.value === input.dataset.currentFont ? "" : input.value;

        options = buildOptions(query);
        activeIndex = Math.min(activeIndex, options.length - 1);

        let lastGroup = null;

        list.innerHTML = options
            .map((option, index) => {
                const header =
                    option.group !== lastGroup
                        ? `<div class="devstyle-font-group" role="presentation">${option.group}</div>`
                        : "";

                lastGroup = option.group;

                const label = option.custom
                    ? `Use “${escapeHTML(option.name)}”`
                    : escapeHTML(option.name);

                return `
                    ${header}
                    <div class="devstyle-font-option ${index === activeIndex ? "is-active" : ""}"
                        role="option" id="devstyle-font-option-${index}" data-font-index="${index}"
                        aria-selected="${index === activeIndex}"
                        data-font-preview="${escapeAttribute(option.name)}">
                        <span class="devstyle-font-name">${label}</span>
                        ${option.category ? `<span class="devstyle-font-tag">${FONT_CATEGORY_LABEL[option.category]}</span>` : ""}
                    </div>
                `;
            })
            .join("");

        if (!options.length) {
            list.innerHTML = `<div class="devstyle-font-empty">No fonts found</div>`;
        }

        // Preview each name in its own font (set through CSSOM: CSP-safe).
        list.querySelectorAll("[data-font-preview]").forEach((node) => {
            node.querySelector(".devstyle-font-name").style.fontFamily = formatFontFamily(
                node.dataset.fontPreview,
                "sans",
            );
        });

        if (activeIndex >= 0) {
            input.setAttribute("aria-activedescendant", `devstyle-font-option-${activeIndex}`);
            list.querySelector(".is-active")?.scrollIntoView({ block: "nearest" });
        } else {
            input.removeAttribute("aria-activedescendant");
        }
    };

    const choose = (option) => {
        applyFont(element, option);
        input.value = option.name;
        input.dataset.currentFont = option.name;
        close();
    };

    input.addEventListener("focus", () => {
        input.select();
        open();
    });

    input.addEventListener("input", () => {
        activeIndex = 0;
        open();
    });

    input.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (list.hidden) open();
            const step = event.key === "ArrowDown" ? 1 : -1;
            activeIndex = Math.max(0, Math.min(options.length - 1, activeIndex + step));
            render();
        } else if (event.key === "Enter") {
            event.preventDefault();
            const option = options[activeIndex >= 0 ? activeIndex : 0];
            if (option) choose(option);
        } else if (event.key === "Escape") {
            event.preventDefault();
            input.value = input.dataset.currentFont;
            close();
            input.blur();
        }
    });

    // mousedown (not click) so it fires before the input loses focus.
    list.addEventListener("mousedown", (event) => {
        const row = event.target.closest("[data-font-index]");
        if (!row) return;
        event.preventDefault();
        choose(options[Number(row.dataset.fontIndex)]);
    });

    input.addEventListener("blur", () => {
        setTimeout(() => {
            if (uiRoot?.activeElement !== input) {
                input.value = input.dataset.currentFont;
                close();
            }
        }, 120);
    });

    updateFontActions(element);
}

async function applyFont(element, option) {
    const google = getGoogleFont(option.name);
    const category = google?.category || SYSTEM_FONTS.find(([name]) => name === option.name)?.[1];

    applyStyle(element, { fontFamily: formatFontFamily(option.name, category) });

    updateFontActions(element);

    if (!google) {
        setStatus(`Font: ${option.name}`);
        return;
    }

    setStatus(`Loading ${google.name}…`, 4000);

    const ok = await ensureGoogleFontLoaded(google);

    // The stylesheet can load while the font files are still blocked
    // (font-src), so ask the browser whether the font is usable.
    let usable = ok;

    if (ok) {
        try {
            const faces = await document.fonts.load(`16px "${google.name}"`);
            usable = faces.length > 0;
        } catch {
            usable = false;
        }
    }

    const warning = uiById("devstyle-font-warning");

    if (warning) {
        warning.hidden = usable;
        warning.textContent = usable
            ? ""
            : `This site blocks Google Fonts, so ${google.name} can't be shown here. The CSS you copy will still load it on your own site.`;
    }

    setStatus(usable ? `Font: ${google.name}` : `${google.name} is blocked on this site`);
}

// "Copy <link>" / "Copy @import" for the current Google Font.
function updateFontActions(element) {
    const box = uiById("devstyle-font-actions");

    if (!box) {
        return;
    }

    // Prefer the inline value: a site's `font-family: ... !important`
    // can hide the edit in the computed style.
    const family = element.style.fontFamily || getComputedStyle(element).fontFamily;
    const font = getGoogleFont(getPrimaryFamily(family));

    if (!font) {
        box.innerHTML = "";
        return;
    }

    const url = googleFontUrl([font]);

    box.innerHTML = `
        <span>Google Font</span>
        <button type="button" data-font-copy="link">Copy &lt;link&gt;</button>
        <button type="button" data-font-copy="import">Copy @import</button>
    `;

    box.querySelector('[data-font-copy="link"]').addEventListener("click", () =>
        copyText(`<link href="${url}" rel="stylesheet">`, "Font <link> copied!"),
    );

    box.querySelector('[data-font-copy="import"]').addEventListener("click", () =>
        copyText(`@import url("${url}");`, "Font @import copied!"),
    );
}
