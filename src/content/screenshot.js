// =====================================================
// FULL PAGE IMAGE
//
// Scrolls the page one screen at a time, has the background
// capture each screen, and joins them on a canvas into one PNG.
// Fixed and sticky elements (headers, chat bubbles) are hidden
// after the first screen so they don't repeat down the image.
// =====================================================

// Chrome allows about two captures per second.
const CAPTURE_GAP_MS = 560;

// Canvas limits in Chrome.
const MAX_CANVAS_SIDE = 32000;
const MAX_CANVAS_AREA = 260_000_000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const nextFrames = () =>
    new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = src;
    });
}

function pageHeight() {
    return Math.max(
        document.documentElement.scrollHeight,
        document.body?.scrollHeight || 0,
        document.documentElement.clientHeight,
    );
}

let capturing = false;

async function captureFullPage({ onProgress = () => {} } = {}) {
    if (capturing) return null;
    capturing = true;

    const scroller = document.scrollingElement || document.documentElement;
    const startX = scroller.scrollLeft;
    const startY = scroller.scrollTop;
    const viewWidth = document.documentElement.clientWidth;
    const viewHeight = window.innerHeight;
    const hiddenFixed = [];
    const host = uiHost;
    const previousBehavior = document.documentElement.style.scrollBehavior;

    // DevStyle's own UI stays out of the picture.
    if (host) host.style.setProperty("display", "none", "important");
    clearLayoutHighlight?.();
    document.documentElement.style.scrollBehavior = "auto";

    try {
        let total = pageHeight();
        const ratio = window.devicePixelRatio || 1;

        // Keep the canvas within what Chrome can draw.
        const maxHeight = Math.floor(
            Math.min(MAX_CANVAS_SIDE / ratio, MAX_CANVAS_AREA / (viewWidth * ratio * ratio)),
        );
        const clipped = total > maxHeight;
        total = Math.min(total, maxHeight);

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewWidth * ratio);
        canvas.height = Math.round(total * ratio);
        const context = canvas.getContext("2d");

        const steps = Math.max(1, Math.ceil(total / viewHeight));
        let lastCapture = 0;

        for (let step = 0; step < steps; step++) {
            scroller.scrollTo(0, step * viewHeight);
            await nextFrames();
            await wait(Math.max(120, CAPTURE_GAP_MS - (Date.now() - lastCapture)));

            const y = scroller.scrollTop;

            lastCapture = Date.now();
            const response = await askBackground({ type: "DEVSTYLE_CAPTURE" });

            if (!response?.ok) {
                throw new Error(response?.error || "Chrome didn't allow the capture");
            }

            const image = await loadImage(response.dataUrl);

            // The capture may include a scrollbar on the right.
            const scale = image.width / window.innerWidth;
            const sourceWidth = viewWidth * scale;
            const visible = Math.min(viewHeight, total - y);

            context.drawImage(
                image,
                0,
                0,
                sourceWidth,
                visible * scale,
                0,
                Math.round(y * ratio),
                canvas.width,
                Math.round(visible * ratio),
            );

            onProgress(step + 1, steps);

            if (step === 0) {
                for (const element of document.querySelectorAll("body *")) {
                    const position = getComputedStyle(element).position;
                    if ((position === "fixed" || position === "sticky") && !isDevStyleUI(element)) {
                        hiddenFixed.push([
                            element,
                            element.style.getPropertyValue("visibility"),
                            element.style.getPropertyPriority("visibility"),
                        ]);
                        element.style.setProperty("visibility", "hidden", "important");
                    }
                }
            }

            if (y + viewHeight >= total) break;
        }

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));

        return { blob, clipped, width: canvas.width, height: canvas.height };
    } finally {
        for (const [element, value, priority] of hiddenFixed) {
            if (value) element.style.setProperty("visibility", value, priority);
            else element.style.removeProperty("visibility");
        }

        scroller.scrollTo(startX, startY);
        document.documentElement.style.scrollBehavior = previousBehavior;
        if (host) host.style.removeProperty("display");
        capturing = false;
    }
}

async function downloadFullPageImage() {
    const button = uiById("devstyle-export-screenshot");
    const hostName = location.hostname.replace(/^www\./, "") || "page";

    if (button) button.disabled = true;
    setExportNote("Capturing the page… keep this tab open");

    try {
        const result = await captureFullPage({
            onProgress: (done, total) => setExportNote(`Capturing ${done} / ${total}…`),
        });

        if (!result) return;

        const name = `${hostName}-full-page.png`;

        saveBlob(result.blob, name);
        setExportNote(
            `Saved ${name} · ${result.width}×${result.height}${result.clipped ? " · very long page, cut to fit" : ""}`,
        );
    } catch (error) {
        setExportNote(
            /activeTab|all_urls/.test(error.message)
                ? "Chrome needs a click first: press the DevStyle icon in the toolbar, then try again"
                : `Couldn't capture the page: ${error.message}`,
        );
    } finally {
        if (button) button.disabled = false;
    }
}
