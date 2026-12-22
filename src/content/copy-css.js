// =====================================================
// COPY CSS
// =====================================================

async function copyChangedCSS(element) {
    const inlineStyles = element.style;

    let css = "";

    for (let i = 0; i < inlineStyles.length; i++) {
        const property = inlineStyles[i];

        const value = inlineStyles.getPropertyValue(property);

        css += `${property}: ${value};\n`;
    }

    try {
        await navigator.clipboard.writeText(css);

        const status = document.getElementById("devstyle-status");

        status.textContent = "CSS copied!";

        setTimeout(() => {
            if (status) {
                status.textContent = "Changes are applied instantly";
            }
        }, 1500);
    } catch (error) {
        console.error("Failed to copy CSS:", error);
    }
}
