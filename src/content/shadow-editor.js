// =====================================================
// SHADOW BUILDER (Effects → Box Shadow)
// Presets plus up to three layers, each with X / Y / blur /
// spread sliders, color, opacity and inset.
// =====================================================

const MAX_SHADOW_LAYERS = 3;

const SHADOW_PRESET_LABELS = {
    none: "None",
    soft: "Soft",
    card: "Card",
    floating: "Floating",
    inner: "Inner",
    glow: "Glow",
};

const SHADOW_SLIDERS = [
    { key: "x", label: "X", min: -50, max: 50 },
    { key: "y", label: "Y", min: -50, max: 50 },
    { key: "blur", label: "Blur", min: 0, max: 100 },
    { key: "spread", label: "Spread", min: -50, max: 50 },
];

function renderShadowField(element, property) {
    const presets = Object.entries(SHADOW_PRESET_LABELS)
        .map(
            ([key, label]) =>
                `<button type="button" class="devstyle-shadow-preset" data-shadow-preset="${key}"
                    title="${label} shadow"><span class="devstyle-shadow-sample" data-sample="${key}"></span>${label}</button>`,
        )
        .join("");

    return `
        <div class="devstyle-field devstyle-shadow-field" data-property-name="box shadow drop shadow elevation effects">
            <label>${property.label}</label>
            <div class="devstyle-shadow-presets">${presets}</div>
            <div class="devstyle-shadow-layers" id="devstyle-shadow-layers"></div>
            <button type="button" class="devstyle-shadow-add" id="devstyle-shadow-add">+ Add layer</button>
        </div>
    `;
}

function setupShadowEditor(element) {
    const container = uiById("devstyle-shadow-layers");

    if (!container) {
        return;
    }

    // Preset samples show the actual shadow (set through CSSOM).
    panel.querySelectorAll("[data-sample]").forEach((sample) => {
        const preset = SHADOW_PRESETS[sample.dataset.sample];
        sample.style.boxShadow = preset === "none" ? "none" : preset;
    });

    let layers = parseShadow(getComputedStyle(element).boxShadow);

    const apply = (mergeKey = "input:box-shadow") => {
        applyStyle(element, { boxShadow: serializeShadow(layers) }, mergeKey);
    };

    const render = () => {
        container.innerHTML = layers.length
            ? layers.map((layer, index) => renderShadowLayer(layer, index)).join("")
            : `<div class="devstyle-shadow-empty">No shadow. Pick a preset or add a layer.</div>`;

        uiById("devstyle-shadow-add").disabled = layers.length >= MAX_SHADOW_LAYERS;

        container.querySelectorAll("[data-shadow-layer]").forEach((row) => {
            const index = Number(row.dataset.shadowLayer);

            row.querySelectorAll("[data-shadow-key]").forEach((input) => {
                input.addEventListener("input", () => {
                    const key = input.dataset.shadowKey;
                    const value = Number(input.value) || 0;

                    layers[index][key] = value;

                    // Keep the slider and number box in step.
                    row.querySelectorAll(`[data-shadow-key="${key}"]`).forEach((other) => {
                        if (other !== input) other.value = value;
                    });

                    apply();
                });
            });

            row.querySelector("[data-shadow-color]").addEventListener("input", (event) => {
                const color = parseColor(event.target.value);
                layers[index].color = { ...color, a: layers[index].color.a };
                apply();
            });

            row.querySelector("[data-shadow-opacity]").addEventListener("input", (event) => {
                layers[index].color = {
                    ...layers[index].color,
                    a: Number(event.target.value) / 100,
                };
                row.querySelector("[data-shadow-opacity-value]").textContent =
                    `${event.target.value}%`;
                apply();
            });

            row.querySelector("[data-shadow-inset]").addEventListener("change", (event) => {
                layers[index].inset = event.target.checked;
                apply(null);
            });

            row.querySelector("[data-shadow-remove]").addEventListener("click", () => {
                layers.splice(index, 1);
                apply(null);
                render();
            });
        });
    };

    panel.querySelectorAll("[data-shadow-preset]").forEach((button) => {
        button.addEventListener("click", () => {
            layers = parseShadow(SHADOW_PRESETS[button.dataset.shadowPreset]);
            apply(null);
            render();
            setStatus(`Shadow: ${SHADOW_PRESET_LABELS[button.dataset.shadowPreset]}`);
        });
    });

    uiById("devstyle-shadow-add").addEventListener("click", () => {
        if (layers.length >= MAX_SHADOW_LAYERS) return;

        layers.push({
            inset: false,
            x: 0,
            y: 4,
            blur: 12,
            spread: 0,
            color: { r: 0, g: 0, b: 0, a: 0.15 },
        });

        apply(null);
        render();
    });

    render();
}

function renderShadowLayer(layer, index) {
    const sliders = SHADOW_SLIDERS.map(
        ({ key, label, min, max }) => `
            <label class="devstyle-shadow-slider">
                <span>${label}</span>
                <input type="range" min="${min}" max="${max}" step="1" value="${layer[key]}"
                    data-shadow-key="${key}" aria-label="${label}">
                <input type="number" value="${layer[key]}" data-shadow-key="${key}" aria-label="${label} in px">
            </label>
        `,
    ).join("");

    const opacity = Math.round(layer.color.a * 100);

    return `
        <div class="devstyle-shadow-layer" data-shadow-layer="${index}">
            <div class="devstyle-shadow-layer-head">
                <span>Layer ${index + 1}</span>
                <label class="devstyle-shadow-inset">
                    <input type="checkbox" data-shadow-inset ${layer.inset ? "checked" : ""}> Inset
                </label>
                <button type="button" data-shadow-remove title="Remove layer ${index + 1}"
                    aria-label="Remove layer ${index + 1}">×</button>
            </div>

            ${sliders}

            <div class="devstyle-shadow-color-row">
                <input type="color" value="${colorToHex(layer.color)}" data-shadow-color aria-label="Shadow color">
                <input type="range" min="0" max="100" step="1" value="${opacity}" data-shadow-opacity
                    aria-label="Shadow opacity">
                <span data-shadow-opacity-value>${opacity}%</span>
            </div>
        </div>
    `;
}
