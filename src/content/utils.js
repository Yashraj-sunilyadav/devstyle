// =====================================================
// RGB TO HEX
// =====================================================

function rgbToHex(rgb) {
    if (!rgb || rgb === "transparent") {
        return "#000000";
    }

    const values = rgb.match(/\d+/g);

    if (!values || values.length < 3) {
        return "#000000";
    }

    return (
        "#" +
        values
            .slice(0, 3)
            .map((value) => Number(value).toString(16).padStart(2, "0"))
            .join("")
    );
}

// =====================================================
// ESCAPE HTML
// =====================================================

function escapeHTML(value) {
    const div = document.createElement("div");

    div.textContent = value;

    return div.innerHTML;
}

// =====================================================
// ESCAPE ATTRIBUTE
// =====================================================

function escapeAttribute(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}
