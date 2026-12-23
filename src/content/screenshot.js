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

// Enough for very long pages (about 100 screens).
const MAX_FRAMES = 100;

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

// Many apps don't scroll the page: the body is fixed to the
// window and a box inside it scrolls. That box is what we step
// through, from its top to its last scroll position.
function findScroller() {
    const root = document.scrollingElement || document.documentElement;

    // overflow: hidden on <html>, or on <body> when <html> leaves
    // it, means the window itself never scrolls.
    const htmlOverflow = getComputedStyle(document.documentElement).overflowY;
    const bodyOverflow = document.body ? getComputedStyle(document.body).overflowY : "visible";
    const locked =
        ["hidden", "clip"].includes(htmlOverflow) ||
        (htmlOverflow === "visible" && ["hidden", "clip"].includes(bodyOverflow));

    if (!locked && root.scrollHeight > window.innerHeight + 4) {
        return { element: root, isPage: true };
    }

    let best = null;
    let bestArea = 0;

    for (const element of document.querySelectorAll("body *")) {
        if (isDevStyleUI(element) || element.scrollHeight <= element.clientHeight + 4) continue;

        const overflow = getComputedStyle(element).overflowY;
        if (overflow !== "auto" && overflow !== "scroll" && overflow !== "overlay") continue;

        const rect = element.getBoundingClientRect();
        const area =
            Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0)) *
            rect.width;

        if (area > bestArea) {
            best = element;
            bestArea = area;
        }
    }

    // Small scroll boxes (a dropdown, a code block) aren't the page.
    if (best && bestArea > window.innerWidth * window.innerHeight * 0.25) {
        return { element: best, isPage: false };
    }

    return { element: root, isPage: true };
}

let capturing = false;

async function captureFrame(lastCapture) {
    await nextFrames();
    await wait(Math.max(150, CAPTURE_GAP_MS - (Date.now() - lastCapture)));

    const response = await askBackground({ type: "DEVSTYLE_CAPTURE" });

    if (!response?.ok) {
        throw new Error(response?.error || "Chrome didn't allow the capture");
    }

    return loadImage(response.dataUrl);
}

async function captureFullPage({ onProgress = () => {} } = {}) {
    if (capturing) return null;
    capturing = true;

    const { element: scroller, isPage } = findScroller();
    const startX = scroller.scrollLeft;
    const startY = scroller.scrollTop;
    const viewWidth = document.documentElement.clientWidth;
    const viewHeight = window.innerHeight;
    const hiddenFixed = [];
    const host = uiHost;
    const previousBehavior = [
        document.documentElement.style.scrollBehavior,
        scroller.style.scrollBehavior,
    ];

    // DevStyle's own UI stays out of the picture.
    if (host) host.style.setProperty("display", "none", "important");
    clearLayoutHighlight?.();
    document.documentElement.style.scrollBehavior = "auto";
    scroller.style.scrollBehavior = "auto";

    // A scroll box's scrollbar would show on every slice.
    const previousScrollbar = scroller.style.scrollbarWidth;
    if (!isPage) scroller.style.scrollbarWidth = "none";

    // The scrolled area inside the window: the whole window for a
    // page, or the box for an app.
    const box = isPage
        ? { top: 0, bottom: viewHeight }
        : (() => {
              const rect = scroller.getBoundingClientRect();
              return {
                  top: Math.max(0, rect.top + scroller.clientTop),
                  bottom: Math.min(
                      viewHeight,
                      rect.top + scroller.clientTop + scroller.clientHeight,
                  ),
              };
          })();
    const step = Math.max(50, box.bottom - box.top);

    try {
        // Go through the content from the top to the last scroll
        // position. The height is read again each time: pages that
        // load more while you scroll keep growing.
        scroller.scrollTo(0, 0);
        const frames = [];
        let lastCapture = 0;
        let y = 0;

        for (let index = 0; index < MAX_FRAMES; index++) {
            scroller.scrollTo(0, y);
            const image = await captureFrame(lastCapture);
            lastCapture = Date.now();

            frames.push({ image, offset: scroller.scrollTop });

            const maxScroll = scroller.scrollHeight - scroller.clientHeight;
            onProgress(index + 1, Math.max(index + 1, Math.ceil(scroller.scrollHeight / step)));

            if (index === 0) hideRepeatingElements(hiddenFixed, scroller, isPage);

            if (scroller.scrollTop >= maxScroll - 1) break;

            y = Math.min(scroller.scrollTop + step, maxScroll);
        }

        // The image: what's above the scroll box, all of its content,
        // then what's below it.
        const contentHeight = frames.at(-1).offset + step;
        const below = viewHeight - box.bottom;
        const ratio = window.devicePixelRatio || 1;
        const maxHeight = Math.floor(
            Math.min(MAX_CANVAS_SIDE / ratio, MAX_CANVAS_AREA / (viewWidth * ratio * ratio)),
        );
        const fullHeight = box.top + contentHeight + below;
        const total = Math.min(fullHeight, maxHeight);

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewWidth * ratio);
        canvas.height = Math.round(total * ratio);
        const context = canvas.getContext("2d");

        const draw = (image, sourceTop, height, targetTop) => {
            const scale = image.width / window.innerWidth;
            const clipped = Math.min(height, total - targetTop);
            if (clipped <= 0) return;
            context.drawImage(
                image,
                0,
                sourceTop * scale,
                viewWidth * scale,
                clipped * scale,
                0,
                Math.round(targetTop * ratio),
                canvas.width,
                Math.round(clipped * ratio),
            );
        };

        // Above the scroll box (an app's top bar), from the first frame.
        if (box.top > 0) draw(frames[0].image, 0, box.top, 0);

        for (const { image, offset } of frames) {
            draw(image, box.top, step, box.top + offset);
        }

        // Below the scroll box, from the last frame.
        if (below > 0) draw(frames.at(-1).image, box.bottom, below, box.top + contentHeight);

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));

        return {
            blob,
            clipped: fullHeight > maxHeight,
            width: canvas.width,
            height: canvas.height,
            frames: frames.length,
        };
    } finally {
        for (const [element, value, priority] of hiddenFixed) {
            if (value) element.style.setProperty("visibility", value, priority);
            else element.style.removeProperty("visibility");
        }

        scroller.scrollTo(startX, startY);
        document.documentElement.style.scrollBehavior = previousBehavior[0];
        scroller.style.scrollBehavior = previousBehavior[1];
        if (!isPage) scroller.style.scrollbarWidth = previousScrollbar;
        if (host) host.style.removeProperty("display");
        capturing = false;
    }
}

// After the first screen, fixed and sticky elements would show up
// again on every screen; they're hidden for the rest.
function hideRepeatingElements(list, scroller, isPage) {
    const scope = isPage ? document.body : scroller;

    for (const element of scope.querySelectorAll("*")) {
        const position = getComputedStyle(element).position;

        if ((position === "fixed" || position === "sticky") && !isDevStyleUI(element)) {
            list.push([
                element,
                element.style.getPropertyValue("visibility"),
                element.style.getPropertyPriority("visibility"),
            ]);
            element.style.setProperty("visibility", "hidden", "important");
        }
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
