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

// Shown first, in this order, when the search box is empty.
// The full catalog (google-fonts-data.js) follows alphabetically.
const POPULAR_FONTS = [
    "Inter",
    "Roboto",
    "Open Sans",
    "Poppins",
    "Montserrat",
    "Lato",
    "Raleway",
    "Nunito",
    "Work Sans",
    "DM Sans",
    "Manrope",
    "Plus Jakarta Sans",
    "Outfit",
    "Rubik",
    "Mulish",
    "Figtree",
    "Urbanist",
    "Lexend",
    "Sora",
    "Space Grotesk",
    "Karla",
    "Source Sans 3",
    "Noto Sans",
    "Heebo",
    "Archivo",
    "Libre Franklin",
    "Josefin Sans",
    "Quicksand",
    "Cabin",
    "Exo 2",
    "Assistant",
    "IBM Plex Sans",
    "Ubuntu",
    "PT Sans",
    "Barlow",
    "Titillium Web",
    "Mukta",
    "Hind",
    "Kanit",
    "Oswald",
    "Bebas Neue",
    "Anton",
    "Teko",
    "Righteous",
    "Comfortaa",
    "Abril Fatface",
    "Lobster",
    "Cinzel",
    "Playfair Display",
    "Lora",
    "Merriweather",
    "Roboto Slab",
    "EB Garamond",
    "Libre Baskerville",
    "Crimson Text",
    "Cormorant Garamond",
    "Source Serif 4",
    "Noto Serif",
    "Bitter",
    "Fraunces",
    "Alegreya",
    "Domine",
    "Arvo",
    "Zilla Slab",
    "IBM Plex Serif",
    "JetBrains Mono",
    "Fira Code",
    "Roboto Mono",
    "Source Code Pro",
    "Inconsolata",
    "Space Mono",
    "IBM Plex Mono",
    "Dancing Script",
    "Caveat",
    "Pacifico",
    "Satisfy",
    "Great Vibes",
    "Permanent Marker",
    "Indie Flower",
    "Shadows Into Light",
];

const GOOGLE_FONT_BY_NAME = new Map(
    GOOGLE_FONTS_DATA.split("\n").map((line) => {
        const [name, category, weights] = line.split("|");
        return [name.toLowerCase(), { name, category, weights }];
    }),
);

// Popular fonts first, then everything else A-Z.
const GOOGLE_FONTS = (() => {
    const popular = POPULAR_FONTS.map((name) => GOOGLE_FONT_BY_NAME.get(name.toLowerCase())).filter(
        Boolean,
    );
    const popularSet = new Set(popular);

    return [...popular, ...[...GOOGLE_FONT_BY_NAME.values()].filter((f) => !popularSet.has(f))];
})();

// Rows rendered at once; the rest appear as you type.
const FONT_LIST_LIMIT = 80;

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

// Fonts newer than the built-in catalog, found by asking Google.
const discoveredGoogleFonts = new Map();

function getGoogleFont(name) {
    const key = String(name).trim().toLowerCase();

    return GOOGLE_FONT_BY_NAME.get(key) || discoveredGoogleFonts.get(key) || null;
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
        if (await loadFontFaces(googleFontUrl([font]))) {
            return true;
        }

        // If the weight list is ever out of date, Google rejects the
        // whole request; fall back to the regular weight.
        if (font.weights) {
            return loadFontFaces(googleFontUrl([{ ...font, weights: "" }]));
        }

        return false;
    })();

    loadedFontLinks.set(font.name, promise);

    return promise;
}

// Asks the extension to download the font and adds it with the
// FontFace API. Unlike a <link> to Google Fonts, this works on
// sites whose Content-Security-Policy blocks outside fonts, and
// it doesn't log errors there. `family` renames the faces (used
// for list previews, so a preview subset never stands in for the
// real font on the page).
const addedFontFaces = [];

async function loadFontFaces(cssUrl, family = null) {
    let response;

    try {
        response = await chrome.runtime.sendMessage({ type: "DEVSTYLE_FONT", url: cssUrl });
    } catch {
        return false;
    }

    if (!response?.ok || !response.faces.length) {
        return false;
    }

    const results = await Promise.all(
        response.faces.map(async (face) => {
            try {
                const fontFace = new FontFace(family || face.family, base64ToBytes(face.data), {
                    style: face.style,
                    weight: face.weight,
                    unicodeRange: face.unicodeRange,
                    display: "swap",
                });

                await fontFace.load();

                document.fonts.add(fontFace);
                addedFontFaces.push(fontFace);

                return true;
            } catch {
                return false;
            }
        }),
    );

    return results.some(Boolean);
}

function base64ToBytes(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    return bytes.buffer;
}

// Previews load only for rows scrolled into view. The `text=`
// parameter limits each font to the letters of its own name, so
// a preview is about a kilobyte.
const previewedFonts = new Set();

let pendingPreviews = new Set();

let previewTimer = null;

function requestFontPreviews(names) {
    for (const name of names) {
        if (!previewedFonts.has(name) && GOOGLE_FONT_BY_NAME.has(name.toLowerCase())) {
            pendingPreviews.add(name);
        }
    }

    clearTimeout(previewTimer);
    previewTimer = setTimeout(flushFontPreviews, 150);
}

function flushFontPreviews() {
    const names = [...pendingPreviews];

    pendingPreviews = new Set();

    for (const name of names) {
        previewedFonts.add(name);

        const family = name.replace(/ /g, "+");
        const url = `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(name)}&display=swap`;

        // Previews are registered under their own name, see loadFontFaces.
        loadFontFaces(url, previewFamilyName(name));
    }
}

function previewFamilyName(name) {
    return `DevStyle Preview ${name}`;
}

async function discoverGoogleFont(name) {
    const font = { name: name.trim(), category: "", weights: "" };

    if (!/^[\w\s-]+$/.test(font.name)) {
        return null;
    }

    const ok = await loadFontFaces(googleFontUrl([font]));

    if (!ok) {
        return null;
    }

    discoveredGoogleFonts.set(font.name.toLowerCase(), font);
    loadedFontLinks.set(font.name, Promise.resolve(true));

    return font;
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
        for (const { prop, value } of [
            ...getChangedProperties(element),
            ...getChangedStateProperties(element),
        ]) {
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
    let previewObserver = null;
    let options = [];
    let activeIndex = -1;

    const open = () => {
        // Give the list room inside the panel's scroll area.
        if (list.hidden) {
            input.closest(".devstyle-field")?.scrollIntoView({ block: "start" });
        }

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

    const matches = (name, category, q) =>
        !q ||
        name.toLowerCase().includes(q) ||
        FONT_CATEGORY_LABEL[category]?.toLowerCase() === q ||
        (q === "sans-serif" && category === "sans") ||
        (q === "monospace" && category === "mono") ||
        (q === "handwriting" && category === "handwriting");

    let hiddenGoogleCount = 0;

    const buildOptions = (query) => {
        const q = query.trim().toLowerCase();
        const seen = new Set();
        const result = [];

        const add = (name, category, group) => {
            const key = name.toLowerCase();
            if (seen.has(key) || !matches(name, category, q)) return false;
            seen.add(key);
            result.push({ name, category, group, google: Boolean(getGoogleFont(name)) });
            return true;
        };

        for (const name of pageFonts) {
            add(name, getGoogleFont(name)?.category || "", "On this page");
        }

        // Names that start with the search come first, then other
        // matches; popular fonts lead within each.
        let googleMatches = GOOGLE_FONTS.filter(
            (font) => !seen.has(font.name.toLowerCase()) && matches(font.name, font.category, q),
        );

        if (q) {
            const starts = googleMatches.filter((f) => f.name.toLowerCase().startsWith(q));
            const rest = googleMatches.filter((f) => !f.name.toLowerCase().startsWith(q));
            googleMatches = [...starts, ...rest];
        }

        hiddenGoogleCount = Math.max(0, googleMatches.length - FONT_LIST_LIMIT);

        for (const font of googleMatches.slice(0, FONT_LIST_LIMIT)) {
            add(font.name, font.category, "Google Fonts");
        }

        for (const [name, category] of SYSTEM_FONTS) {
            add(name, category, "System");
        }

        // Anything typed can still be used as a font name. If it's a
        // Google font newer than the built-in list, picking it checks
        // with Google and loads it.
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
                        ? `<div class="devstyle-font-group" role="presentation" data-font-group="${option.group}">${option.group}</div>`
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

        if (hiddenGoogleCount) {
            const firstSystem = list.querySelector('[data-font-group="System"]');
            const note = `<div class="devstyle-font-more" role="presentation">+ ${hiddenGoogleCount.toLocaleString()} more Google Fonts. Keep typing to find them.</div>`;

            if (firstSystem) {
                firstSystem.insertAdjacentHTML("beforebegin", note);
            } else {
                list.insertAdjacentHTML("beforeend", note);
            }
        }

        if (!options.length) {
            list.innerHTML = `<div class="devstyle-font-empty">No fonts found</div>`;
        }

        previewObserver?.disconnect();

        previewObserver = new IntersectionObserver(
            (entries) => {
                const visible = entries.filter((e) => e.isIntersecting).map((e) => e.target);

                requestFontPreviews(visible.map((row) => row.dataset.fontPreview));

                visible.forEach((row) => previewObserver.unobserve(row));
            },
            { root: list, rootMargin: "120px 0px" },
        );

        list.querySelectorAll("[data-font-preview]").forEach((row) => previewObserver.observe(row));

        // Preview each name in its own font (set through CSSOM: CSP-safe).
        list.querySelectorAll("[data-font-preview]").forEach((node) => {
            const name = node.dataset.fontPreview;

            node.querySelector(".devstyle-font-name").style.fontFamily =
                `"${previewFamilyName(name)}", ${formatFontFamily(name, "sans")}`;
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
    let google = getGoogleFont(option.name);
    const category = google?.category || SYSTEM_FONTS.find(([name]) => name === option.name)?.[1];

    applyStyle(element, { fontFamily: formatFontFamily(option.name, category) });

    updateFontActions(element);

    // A typed name that isn't in the catalog may be a Google font
    // released after this version of DevStyle: ask Google.
    if (!google && option.custom) {
        setStatus(`Checking Google Fonts for ${option.name}…`, 4000);

        google = await discoverGoogleFont(option.name);

        if (google) {
            updateFontActions(element);
        }
    }

    if (!google) {
        setStatus(`Font: ${option.name}`);
        return;
    }

    setStatus(`Loading ${google.name}…`, 4000);

    const ok = await ensureGoogleFontLoaded(google);

    const usable = ok;

    const warning = uiById("devstyle-font-warning");

    if (warning) {
        warning.hidden = usable;
        warning.textContent = usable
            ? ""
            : `Couldn't download ${google.name} from Google Fonts. Check your internet connection. The CSS you copy will still load it on your own site.`;
    }

    setStatus(usable ? `Font: ${google.name}` : `Couldn't load ${google.name}`);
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
