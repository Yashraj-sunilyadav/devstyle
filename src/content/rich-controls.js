// =====================================================
// RICH CONTROLS
//
// - segmented: a row of buttons for keyword values
//   (decoration, case, alignment)
// - italic toggle next to the font weight
// - range: slider + number (opacity)
// - filter: Gray / Invert / Blur / None presets
// - border: style, width, color for all sides or one side,
//   and the radius
// - More properties: everything else the element has, editable,
//   plus "Add property"
// =====================================================

// "all" | "top" | "right" | "bottom" | "left"
let borderSide = "all";

let morePropertiesExpanded = false;

const FILTER_PRESETS = [
    { id: "gray", text: "Gray", value: "grayscale(1)", title: "Grayscale" },
    { id: "invert", text: "Invert", value: "invert(1)", title: "Invert colors" },
    { id: "blur", text: "Blur", value: "blur(4px)", title: "Blur 4px" },
    { id: "none", text: "None", value: "none", title: "No filter" },
];

// Shown in More properties, in this order, when they aren't
// covered by a control above.
const MORE_PROPERTIES = [
    "box-sizing",
    "overflow",
    "overflow-x",
    "overflow-y",
    "cursor",
    "visibility",
    "white-space",
    "word-break",
    "overflow-wrap",
    "text-overflow",
    "text-indent",
    "text-shadow",
    "word-spacing",
    "vertical-align",
    "font-style",
    "font-stretch",
    "font-variant-ligatures",
    "font-variant-caps",
    "font-variant-numeric",
    "font-variant-east-asian",
    "text-decoration-style",
    "text-decoration-color",
    "text-decoration-thickness",
    "text-underline-offset",
    "min-width",
    "max-width",
    "min-height",
    "max-height",
    "aspect-ratio",
    "object-fit",
    "object-position",
    "transform",
    "transform-origin",
    "transition",
    "animation",
    "backdrop-filter",
    "mix-blend-mode",
    "isolation",
    "outline",
    "outline-offset",
    "list-style",
    "background-image",
    "background-size",
    "background-position",
    "background-repeat",
    "background-clip",
    "float",
    "clear",
    "pointer-events",
    "user-select",
    "resize",
    "will-change",
    "content-visibility",
    "writing-mode",
    "direction",
    "scroll-behavior",
    "columns",
];

// Properties that already have a control in the Edit tab.
const COVERED_PROPERTIES = new Set([
    "width",
    "height",
    "position",
    "top",
    "right",
    "bottom",
    "left",
    "z-index",
    "font-family",
    "font-size",
    "font-weight",
    "color",
    "line-height",
    "letter-spacing",
    "text-align",
    "text-decoration-line",
    "text-transform",
    "background-color",
    "opacity",
    "filter",
    "margin",
    "padding",
    "gap",
    "box-shadow",
    "display",
]);

const camel = (prop) => prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

// ---------- segmented ----------

function segmentedValue(element, property) {
    const value = getComputedStyle(element)[property.property] || "";
    const first = value.split(" ")[0];

    return property.match?.[first] || first;
}

function renderSegmentedField(element, property) {
    const current = segmentedValue(element, property);

    const buttons = property.options
        .map(
            (option) => `
                <button type="button" data-seg-property="${property.property}" data-seg-value="${option.value}"
                    class="${current === option.value ? "is-active" : ""}" aria-pressed="${current === option.value}"
                    title="${option.title}" aria-label="${option.title}">
                    ${option.icon ? icon(option.icon, 15) : `<span style="${option.style || ""}">${option.text}</span>`}
                </button>
            `,
        )
        .join("");

    return `
        <div class="devstyle-field devstyle-field-inline" data-property-name="${`${property.label} ${property.keywords || ""}`.trim().toLowerCase()}">
            <label>${property.label}</label>
            <div class="devstyle-seg" role="group" aria-label="${property.label}">${buttons}</div>
        </div>
    `;
}

function markSegment(group, value) {
    group.querySelectorAll("button").forEach((button) => {
        const on = button.dataset.segValue === value;
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-pressed", String(on));
    });
}

// ---------- italic ----------

function renderItalicToggle(element) {
    const italic = getComputedStyle(element).fontStyle === "italic";

    return `<button type="button" class="devstyle-italic ${italic ? "is-active" : ""}" id="devstyle-italic"
        aria-pressed="${italic}" title="Italic" aria-label="Italic">${icon("italic", 15)}</button>`;
}

// ---------- range ----------

function renderRangeField(element, property) {
    const value = parseFloat(getComputedStyle(element)[property.property]);
    const shown = Number.isNaN(value) ? property.max : value;

    return `
        <div class="devstyle-field devstyle-field-inline" data-property-name="${`${property.label} ${property.keywords || ""}`.trim().toLowerCase()}">
            <label>${property.label}</label>
            <div class="devstyle-range-row">
                <input type="range" min="${property.min}" max="${property.max}" step="${property.step}"
                    value="${shown}" data-range-property="${property.property}" aria-label="${property.label}"
                    style="--fill: ${((shown - property.min) / (property.max - property.min)) * 100}%">
                <input type="number" min="${property.min}" max="${property.max}" step="${property.step}"
                    value="${shown}" data-property="${property.property}" aria-label="${property.label} value">
            </div>
        </div>
    `;
}

// ---------- filter ----------

function currentFilterPreset(element) {
    const value = getComputedStyle(element).filter;

    if (!value || value === "none") return "none";

    return (
        FILTER_PRESETS.find(
            (preset) => preset.value === value || value.startsWith(preset.value.split("(")[0]),
        )?.id || ""
    );
}

function renderFilterField(element, property) {
    const current = currentFilterPreset(element);

    const buttons = FILTER_PRESETS.map(
        (preset) => `
            <button type="button" data-filter-preset="${preset.id}" class="${current === preset.id ? "is-active" : ""}"
                aria-pressed="${current === preset.id}" title="${preset.title}">${preset.text}</button>
        `,
    ).join("");

    return `
        <div class="devstyle-field devstyle-field-inline" data-property-name="${`${property.label} ${property.keywords || ""}`.trim().toLowerCase()}">
            <label>${property.label}</label>
            <div class="devstyle-seg devstyle-seg-text" role="group" aria-label="Filter">${buttons}</div>
        </div>
    `;
}

// ---------- border ----------

function borderProp(part) {
    // part: "Width" | "Style" | "Color"
    return borderSide === "all"
        ? `border${part}`
        : `border${borderSide[0].toUpperCase()}${borderSide.slice(1)}${part}`;
}

function renderBorderField(element) {
    const styles = getComputedStyle(element);
    const side = borderSide === "all" ? "top" : borderSide;
    const width = parseFloat(styles[`border${side[0].toUpperCase()}${side.slice(1)}Width`]) || 0;
    const style = styles[`border${side[0].toUpperCase()}${side.slice(1)}Style`];
    const color = styles[`border${side[0].toUpperCase()}${side.slice(1)}Color`];
    const radius = parseFloat(styles.borderTopLeftRadius) || 0;

    const sides = [
        ["all", "sideAll", "All sides"],
        ["top", "sideTop", "Top"],
        ["right", "sideRight", "Right"],
        ["bottom", "sideBottom", "Bottom"],
        ["left", "sideLeft", "Left"],
    ]
        .map(
            ([id, iconName, title]) => `
                <button type="button" data-border-side="${id}" class="${borderSide === id ? "is-active" : ""}"
                    aria-pressed="${borderSide === id}" title="${title}" aria-label="${title}">${icon(iconName, 15)}</button>
            `,
        )
        .join("");

    const styleOptions = [
        "none",
        "solid",
        "dashed",
        "dotted",
        "double",
        "groove",
        "ridge",
        "inset",
        "outset",
    ]
        .map(
            (option) =>
                `<option value="${option}" ${style === option ? "selected" : ""}>${option[0].toUpperCase()}${option.slice(1)}</option>`,
        )
        .join("");

    return `
        <div class="devstyle-field devstyle-field-inline" data-property-name="border sides">
            <label>Sides</label>
            <div class="devstyle-seg" role="group" aria-label="Which border to edit">${sides}</div>
        </div>

        <div class="devstyle-field devstyle-field-inline" data-property-name="border style width">
            <label>Style</label>
            <div class="devstyle-border-row">
                <select data-property="${borderProp("Style")}" aria-label="Border style">${styleOptions}</select>
                <div class="devstyle-input-row">
                    <input type="number" min="0" value="${width}" data-property="${borderProp("Width")}" aria-label="Border width">
                    <span class="devstyle-unit">px</span>
                </div>
            </div>
        </div>

        ${renderColorField(element, { label: "Color", property: borderProp("Color") }, color)
            .replace(
                'class="devstyle-field devstyle-color-field"',
                'class="devstyle-field devstyle-color-field devstyle-field-inline"',
            )
            .replace('data-property-name="color"', 'data-property-name="border color"')}

        <div class="devstyle-field devstyle-field-inline" data-property-name="border radius">
            <label>Radius</label>
            <div class="devstyle-input-row devstyle-input-short">
                <input type="number" min="0" value="${radius}" data-property="borderRadius" aria-label="Border radius">
                <span class="devstyle-unit">px</span>
            </div>
        </div>
    `;
}

// ---------- More properties ----------

const defaultStylesCache = new Map();

// Values an element of this tag has with no page CSS, to tell
// which properties the page actually set.
function defaultStylesFor(tag) {
    if (defaultStylesCache.has(tag)) return defaultStylesCache.get(tag);

    const values = {};

    try {
        const probe = document.createElement(tag);
        probe.setAttribute("data-devstyle-probe", "");
        // Off-screen, not hidden: visibility and pointer-events must
        // keep their defaults to compare against.
        probe.style.cssText = "position: absolute; left: -10000px; top: -10000px;";
        (document.body || document.documentElement).appendChild(probe);
        const computed = getComputedStyle(probe);
        for (const prop of MORE_PROPERTIES) values[prop] = computed.getPropertyValue(prop);
        probe.remove();
    } catch {
        // Some tags can't be created here; everything then counts as set.
    }

    defaultStylesCache.set(tag, values);
    return values;
}

function getMoreProperties(element) {
    const computed = getComputedStyle(element);
    const defaults = defaultStylesFor(element.tagName.toLowerCase());
    const inline = [...element.style].filter(
        (prop) =>
            !COVERED_PROPERTIES.has(prop) &&
            !/^(margin|padding|border)-/.test(prop) &&
            prop !== "border-radius",
    );

    const rows = new Map();

    for (const prop of inline) {
        rows.set(prop, { prop, value: element.style.getPropertyValue(prop), set: true });
    }

    for (const prop of MORE_PROPERTIES) {
        if (rows.has(prop)) continue;
        const value = computed.getPropertyValue(prop);
        rows.set(prop, {
            prop,
            value,
            // Origins depend on the element's size, not on page CSS.
            set:
                !prop.endsWith("-origin") &&
                prop !== "object-position" &&
                defaults[prop] !== undefined &&
                defaults[prop] !== value,
        });
    }

    // Set values first, then the rest in the list's order.
    return [...rows.values()].sort((a, b) => Number(b.set) - Number(a.set));
}

function renderMoreCategory(element) {
    const rows = getMoreProperties(element);
    const shown = morePropertiesExpanded ? rows : rows.slice(0, 6);

    return `
        <section class="devstyle-category" data-category="more">
            <button class="devstyle-category-header" data-category-toggle="more" type="button">
                <span class="devstyle-category-left">
                    <span class="devstyle-category-icon">${icon("dots")}</span>
                    <span>More properties</span>
                </span>
                <span class="devstyle-arrow">${icon("chevron")}</span>
            </button>

            <div class="devstyle-category-content" data-category-content="more">
                <div class="devstyle-more-props">
                    ${shown
                        .map(
                            ({ prop, value, set }) => `
                                <div class="devstyle-more-row ${set ? "is-set" : ""}" data-property-name="${prop}">
                                    <label for="devstyle-more-${prop}" title="${prop}">${prop}</label>
                                    <input type="text" id="devstyle-more-${prop}" value="${escapeAttribute(value)}"
                                        data-property="${camel(prop)}" spellcheck="false" autocomplete="off">
                                </div>
                            `,
                        )
                        .join("")}
                </div>
                ${
                    rows.length > 6
                        ? `<button type="button" class="devstyle-more-toggle" id="devstyle-more-toggle">${morePropertiesExpanded ? "Show less" : `Show all ${rows.length}`}</button>`
                        : ""
                }
                <form class="devstyle-add-prop" id="devstyle-add-prop" autocomplete="off">
                    <input type="text" id="devstyle-add-prop-name" placeholder="property" list="devstyle-prop-names" spellcheck="false" aria-label="Property name">
                    <input type="text" id="devstyle-add-prop-value" placeholder="value" spellcheck="false" aria-label="Value">
                    <button type="submit" class="devstyle-icon-button" title="Add property" aria-label="Add property">${icon("plus")}</button>
                    <datalist id="devstyle-prop-names"></datalist>
                </form>
            </div>
        </section>
    `;
}

// ---------- setup ----------

function setupRichControls(element) {
    panel.querySelectorAll("[data-seg-property]").forEach((button) => {
        button.addEventListener("click", () => {
            const property = button.dataset.segProperty;
            const value = button.dataset.segValue;

            applyStyle(element, { [property]: value });
            markSegment(button.parentElement, value);
        });
    });

    const italic = uiById("devstyle-italic");

    italic?.addEventListener("click", () => {
        const on = getComputedStyle(element).fontStyle !== "italic";
        applyStyle(element, { fontStyle: on ? "italic" : "normal" });
        italic.classList.toggle("is-active", on);
        italic.setAttribute("aria-pressed", String(on));
    });

    panel.querySelectorAll("[data-range-property]").forEach((range) => {
        const property = range.dataset.rangeProperty;
        const number = range.parentElement.querySelector('input[type="number"]');
        const paint = () =>
            range.style.setProperty(
                "--fill",
                `${((range.value - range.min) / (range.max - range.min)) * 100}%`,
            );

        range.addEventListener("input", () => {
            applyStyle(element, { [property]: range.value }, `input:${property}`);
            number.value = range.value;
            paint();
        });

        number.addEventListener("input", () => {
            range.value = number.value;
            paint();
        });
    });

    panel.querySelectorAll("[data-filter-preset]").forEach((button) => {
        button.addEventListener("click", () => {
            const preset = FILTER_PRESETS.find((p) => p.id === button.dataset.filterPreset);
            applyStyle(element, { filter: preset.value });
            markSegment(button.parentElement, null);
            button.classList.add("is-active");
            button.setAttribute("aria-pressed", "true");
        });
    });

    panel.querySelectorAll("[data-border-side]").forEach((button) => {
        button.addEventListener("click", () => {
            if (button.dataset.borderSide === borderSide) return;
            borderSide = button.dataset.borderSide;
            refreshEditor();
        });
    });

    // A width on a border with no style shows nothing: give it solid.
    const widthInput = panel.querySelector(`input[data-property="${borderProp("Width")}"]`);

    widthInput?.addEventListener("input", () => {
        const styleProp = borderProp("Style");
        if (
            Number(widthInput.value) > 0 &&
            getComputedStyle(element)[borderSide === "all" ? "borderTopStyle" : styleProp] ===
                "none"
        ) {
            applyStyle(element, { [styleProp]: "solid" });
            const select = panel.querySelector(`select[data-property="${styleProp}"]`);
            if (select) select.value = "solid";
        }
    });

    uiById("devstyle-more-toggle")?.addEventListener("click", () => {
        morePropertiesExpanded = !morePropertiesExpanded;
        refreshEditor();
    });

    const form = uiById("devstyle-add-prop");

    if (form) {
        const name = uiById("devstyle-add-prop-name");

        // The property list is filled on first focus; it's long.
        name.addEventListener(
            "focus",
            () => {
                uiById("devstyle-prop-names").innerHTML = [
                    ...getComputedStyle(document.documentElement),
                ]
                    .filter((prop) => !prop.startsWith("-"))
                    .map((prop) => `<option value="${prop}">`)
                    .join("");
            },
            { once: true },
        );

        form.addEventListener("submit", (event) => {
            event.preventDefault();

            const prop = name.value.trim().toLowerCase();
            const value = uiById("devstyle-add-prop-value").value.trim();

            if (!prop || !value) {
                setStatus("Type a property and a value");
                return;
            }

            if (!CSS.supports(prop, value)) {
                setStatus(`${prop}: ${value} isn't valid CSS`);
                return;
            }

            applyStyle(element, { [prop.startsWith("--") ? prop : camel(prop)]: value });
            morePropertiesExpanded = true;
            refreshEditor();
            setStatus(`Added ${prop}`);
        });
    }
}
