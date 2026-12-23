// End-to-end tests: load dist/ in Chrome and drive DevStyle on tests/fixture.html.
// Run with `npm test` (builds first).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { startServer, launch, startInspector } from "./harness.mjs";

let server, url, context, worker, page;
const errors = [];

before(async () => {
    ({ server, url } = await startServer());
    ({ context, worker } = await launch());
});

after(async () => {
    await context?.close();
    server?.close();
});

async function freshPage({ keepStorage = false } = {}) {
    page?.close();
    // Saved changes would otherwise carry over between tests.
    if (!keepStorage) {
        await worker.evaluate(() => chrome.storage.local.clear());
    }
    page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    // Errors thrown by the content script (an isolated world) don't
    // reach "pageerror", so listen for them over CDP as well.
    const cdp = await context.newCDPSession(page);
    await cdp.send("Runtime.enable");
    cdp.on("Runtime.exceptionThrown", (e) =>
        errors.push(e.exceptionDetails.exception?.description || e.exceptionDetails.text),
    );
    page.on("console", (m) => {
        // The "blocked Google Fonts" test fails those requests on purpose.
        const expected = m.location().url?.startsWith("https://fonts.googleapis.com/");
        if (m.type() === "error" && !expected) errors.push(m.text());
    });
    await page.goto(url);
    return page;
}

async function select(selector) {
    await startInspector(worker, page);
    await page.locator(selector).first().click();
    await page.locator("#devstyle-panel").waitFor();
}

async function waitForSavedChanges(timeout = 5000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
        const saved = await worker.evaluate(async () => {
            const all = await chrome.storage.local.get(null);
            return Object.keys(all).some((key) => key.startsWith("devstyle:page:"));
        });
        if (saved) return;
        await page.waitForTimeout(100);
    }
    throw new Error("Changes were not saved in time");
}

async function openTab(tab) {
    const button = page.locator(`[data-panel-tab="${tab}"]`);
    if ((await button.getAttribute("aria-selected")) !== "true") {
        await button.click();
    }
}

async function exportClick(selector) {
    await openTab("export");
    await page.locator(selector).first().click();
}

// Copy CSS / Copy all sit at the bottom of the Edit tab.
async function copyClick(selector) {
    await openTab("edit");
    await page.locator(selector).click();
}

// The format is picked in the Code tab.
async function formatClick(format) {
    await openTab("code");
    await page.locator(`[data-code-tab="${format}"]`).click();
}

// The state picker is a "Normal ▾" menu.
async function pickState(state) {
    await page.locator("#devstyle-state-toggle").click();
    await page.locator(`[data-edit-state="${state}"]`).click();
}

async function moreMenu(selector) {
    await page.locator("#devstyle-more").click();
    await page.locator(selector).click();
}

// "styles" opens the CSS editor, "html" the HTML editor.
async function openCode(view) {
    await openTab("code");
    await page.locator(`[data-code-tab="${view === "html" ? "html" : "css"}"]`).click();
}

async function openCategory(id) {
    await openTab("edit");
    const category = page.locator(`[data-category="${id}"]`);
    if (!(await category.evaluate((el) => el.classList.contains("is-open")))) {
        await page.locator(`[data-category-toggle="${id}"]`).click();
    }
}

const inline = (selector, prop) =>
    page
        .locator(selector)
        .first()
        .evaluate((el, p) => el.style.getPropertyValue(p), prop);

const status = () => page.locator("#devstyle-status").innerText();

test("opens the panel for a clicked element", async () => {
    await freshPage();
    await select("#title");
    const name = await page.locator("#devstyle-selected-element").innerText();
    assert.match(name, /h1.*#title/);
});

test("edits are tracked, undone, redone and reset", async () => {
    await freshPage();
    await select("#title");
    await openCategory("layout");

    await page.locator('#devstyle-panel input[data-property="width"]').fill("250");
    assert.equal(await inline("#title", "width"), "250px");

    // Typing quickly in one field is one undo step.
    await page.locator('#devstyle-panel input[data-property="width"]').fill("300");
    assert.equal(await inline("#title", "width"), "300px");
    assert.match(await page.locator("#devstyle-change-count").innerText(), /1 here/);

    await page.locator("#devstyle-undo").click();
    assert.equal(await inline("#title", "width"), "");

    await page.locator("#devstyle-redo").click();
    assert.equal(await inline("#title", "width"), "300px");

    // Keyboard undo works when focus is not in a text field.
    await page.locator(".devstyle-brand").click();
    await page.keyboard.press("Control+z");
    assert.equal(await inline("#title", "width"), "");
    await page.keyboard.press("Control+Shift+z");
    assert.equal(await inline("#title", "width"), "300px");

    // Open sections survive the re-render after undo/redo.
    assert.ok(
        await page
            .locator('[data-category="layout"]')
            .evaluate((el) => el.classList.contains("is-open")),
    );

    await page.locator("#devstyle-reset-element").click();
    assert.equal(await inline("#title", "width"), "");
    assert.match(await page.locator("#devstyle-change-count").innerText(), /No changes/);
});

test("reset restores the page's own inline style", async () => {
    await freshPage();
    await select(".card");
    await openCategory("typography");

    const colorText = page.locator('#devstyle-panel [data-color-text="color"]');
    await colorText.fill("#ff0000");
    assert.equal(await inline(".card", "color"), "rgb(255, 0, 0)");

    await openCategory("changes");
    await page.locator('[data-reset-property="color"]').click();
    assert.equal(await inline(".card", "color"), "rgb(0, 0, 255)");
});

test("Copy CSS copies only changes, with a unique selector", async () => {
    await freshPage();
    await select(".intro >> nth=1");
    await openCategory("layout");
    await page.locator('#devstyle-panel input[data-property="width"]').fill("120");

    await copyClick("#devstyle-copy");
    await page.waitForFunction(() => true);
    const copied = await page.evaluate(() => navigator.clipboard.readText());

    assert.match(copied, /^\/\* DevStyle: <p> \.intro \*\//);
    assert.match(copied, /p\.intro:nth-of-type\(2\) \{/);
    assert.match(copied, /width: 120px;/);
    // The page's own inline styles and untouched properties are not included.
    assert.doesNotMatch(copied, /color/);

    const selector = copied.split("\n")[1].replace(/ \{$/, "");
    const matches = await page.evaluate(
        (s) => [...document.querySelectorAll(s)].map((el) => el.textContent),
        selector,
    );
    assert.deepEqual(matches, ["Para two"]);
});

test("Copy all exports every edited element", async () => {
    await freshPage();
    await select("#title");
    await openCategory("layout");
    await page.locator('#devstyle-panel input[data-property="height"]').fill("80");

    // H only works when focus is not in a text field.
    await page.locator(".devstyle-brand").click();
    await page.keyboard.press("h");
    await page.locator(".card").click();
    await page.locator("#devstyle-panel").waitFor();
    await openCategory("layout");
    await page.locator('#devstyle-panel input[data-property="width"]').fill("222");

    await copyClick("#devstyle-copy-all");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(copied, /#title \{\n {4}height: 80px;\n\}/);
    assert.match(copied, /div\.card \{\n {4}width: 222px;\n\}/);
    assert.match(await status(), /Copied 2 CSS rules/);
});

test("moving an element is one undo step and leaves static elements alone until dragged", async () => {
    await freshPage();
    await select("#title");
    await openCategory("box-model");

    await page.locator("#devstyle-move-button").click();
    assert.equal(await inline("#title", "position"), "");

    const box = await page.locator("#title").boundingBox();
    await page.mouse.move(box.x + 20, box.y + 10);
    await page.mouse.down();
    await page.mouse.move(box.x + 60, box.y + 40, { steps: 5 });
    await page.mouse.up();

    assert.equal(await inline("#title", "position"), "relative");
    assert.equal(await inline("#title", "left"), "40px");
    assert.equal(await inline("#title", "top"), "30px");

    await page.locator("#devstyle-undo").click();
    assert.equal(await inline("#title", "position"), "");
    assert.equal(await inline("#title", "left"), "");
});

test("resizing a content-box element does not jump on the first move", async () => {
    await freshPage();
    await select(".card");
    await openCategory("box-model");
    await page.locator("#devstyle-resize-button").click();

    const handle = page.locator(".handle-se").first();
    const hb = await handle.boundingBox();
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
    await page.mouse.down();
    await page.mouse.move(hb.x + hb.width / 2 + 1, hb.y + hb.height / 2, { steps: 2 });
    await page.mouse.up();

    // .card is 200px wide with 10px padding (content-box): +1px drag -> 201px.
    assert.equal(await inline(".card", "width"), "201px");
});

test("layout tree hover and click work", async () => {
    await freshPage();
    await select(".card");
    await openCategory("layout-inspector");
    const rows = page.locator("[data-layout-target]");
    await rows.nth(1).hover();
    await rows.nth(1).click();
    const name = await page.locator("#devstyle-selected-element").innerText();
    assert.match(name, /span.*\.a/);
});

test("page CSS doesn't reach the panel and DevStyle CSS doesn't reach the page", async () => {
    await freshPage();
    await select("#title");

    // The fixture page sets `button { background: red !important; padding: 30px !important }`.
    const closeButton = await page
        .locator("#devstyle-close")
        .evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.notEqual(closeButton, "rgb(255, 0, 0)");

    await openTab("edit");
    const copyPadding = await page
        .locator("#devstyle-copy")
        .evaluate((el) => getComputedStyle(el).paddingTop);
    assert.notEqual(copyPadding, "30px");

    // DevStyle's input[type=number] rule used to restyle every number input on the page.
    const pageInputWidth = await page
        .locator("#pageInput")
        .evaluate((el) => getComputedStyle(el).width);
    assert.equal(pageInputWidth, "300px");

    // The UI lives in a shadow root, not in the page's DOM tree.
    assert.equal(await page.evaluate(() => document.getElementById("devstyle-panel")), null);
});

test("typing in the panel doesn't trigger the page's own shortcuts", async () => {
    await freshPage();
    await select("#title");
    const before = await page.evaluate(() => window.pageKeydowns);
    await page.locator("#devstyle-search-input").pressSequentially("width");
    assert.equal(await page.evaluate(() => window.pageKeydowns), before);
});

test("nothing runs on a page until DevStyle is started, and starting twice is safe", async () => {
    await freshPage();
    assert.equal(await page.evaluate(() => document.querySelector("devstyle-root")), null);

    // Before starting, H does nothing (no content script yet).
    await page.keyboard.press("h");
    assert.equal(await page.evaluate(() => document.querySelector("devstyle-root")), null);

    // Start, stop (second call toggles), start again: still one copy.
    await startInspector(worker, page);
    await startInspector(worker, page);
    await select("#title");
    const counts = await page.evaluate(() => ({
        roots: document.querySelectorAll("devstyle-root").length,
        panels: document
            .querySelector("devstyle-root")
            .shadowRoot.querySelectorAll("#devstyle-panel").length,
    }));
    assert.deepEqual(counts, { roots: 1, panels: 1 });
});

test("starting on a chrome:// page fails cleanly", async () => {
    const chromePage = await context.newPage();
    await chromePage.goto("chrome://version");
    await chromePage.bringToFront();
    const result = await worker.evaluate(async () => {
        const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        try {
            await self.devstyleStart(tab.id);
            return "started";
        } catch (error) {
            return error.message;
        }
    });
    assert.notEqual(result, "started");
    await chromePage.close();
});

test("closing and reopening after edits keeps working", async () => {
    await freshPage();
    await select(".card");
    await openCategory("layout");
    await page.locator('#devstyle-panel input[data-property="width"]').fill("240");
    await page.locator("#devstyle-undo").click();
    await page.locator("#devstyle-redo").click();
    await page.locator("#devstyle-close").click();
    await page.setViewportSize({ width: 1000, height: 700 });
    await select("#title");
    assert.match(await page.locator("#devstyle-change-count").innerText(), /1 element edited/);
    await page.setViewportSize({ width: 1280, height: 720 });
});

// ---------------------------------------------------------------
// v2.2 features
// ---------------------------------------------------------------

const clipboard = () => page.evaluate(() => navigator.clipboard.readText());

async function setNumber(property, value) {
    await page.locator(`#devstyle-panel input[data-property="${property}"]`).fill(String(value));
}

test("Tailwind export maps values to theme classes, and the format is remembered", async () => {
    await freshPage();
    await select(".card");
    await openCategory("layout");
    await setNumber("width", 256);
    await openCategory("typography");
    await setNumber("fontSize", 13);
    await page.locator('#devstyle-panel [data-color-text="color"]').fill("#ef4444");
    await openCategory("border");
    await setNumber("borderRadius", 8);

    await formatClick("tailwind");
    await openTab("edit");
    assert.equal((await page.locator("#devstyle-copy").innerText()).trim(), "Copy Tailwind");
    await copyClick("#devstyle-copy");

    assert.equal(await clipboard(), "w-64 text-[13px] text-red-500 rounded-lg");

    // Close, reopen: Tailwind is still selected.
    await page.locator("#devstyle-close").click();
    await select("#title");
    await openTab("code");
    assert.equal(
        await page.locator('[data-export-format="tailwind"]').getAttribute("aria-pressed"),
        "true",
    );
    await formatClick("css");
});

test("React export produces a style object with unitless numbers", async () => {
    await freshPage();
    await select("#title");
    await openCategory("layout");
    await setNumber("width", 120);
    await openCategory("appearance");
    await setNumber("opacity", 0.5);

    await formatClick("react");
    await copyClick("#devstyle-copy");
    assert.equal(await clipboard(), 'style={{\n    width: "120px",\n    opacity: 0.5,\n}}');

    await copyClick("#devstyle-copy-all");
    assert.match(await clipboard(), /^\/\/ #title\nstyle=\{\{/);
    await formatClick("css");
});

test("changes are saved and can be re-applied after a reload", async () => {
    await freshPage();
    await select("#title");
    await openCategory("layout");
    await setNumber("width", 333);
    // The save is debounced: wait until it's in storage.
    await waitForSavedChanges();

    // Reload the page: the edit is gone until re-applied.
    await freshPage({ keepStorage: true });
    assert.equal(await inline("#title", "width"), "");

    await startInspector(worker, page);
    const banner = page.locator("#devstyle-saved-banner");
    await banner.waitFor();
    assert.match(await banner.innerText(), /1 saved change on this page/);

    await banner.locator('[data-saved-action="apply"]').click();
    assert.equal(await inline("#title", "width"), "333px");

    // Re-applied changes are normal changes: undo removes them.
    await page.locator("#title").click();
    await page.locator("#devstyle-panel").waitFor();
    await page.locator("#devstyle-undo").click();
    assert.equal(await inline("#title", "width"), "");
});

test("deleting saved changes means no banner next time", async () => {
    await freshPage();
    await select("#title");
    await openCategory("layout");
    await setNumber("height", 90);
    await page.waitForTimeout(700);

    await freshPage({ keepStorage: true });
    await startInspector(worker, page);
    await page.locator('#devstyle-saved-banner [data-saved-action="clear"]').click();

    await freshPage({ keepStorage: true });
    await startInspector(worker, page);
    await page.waitForTimeout(400);
    assert.equal(await page.locator("#devstyle-saved-banner").count(), 0);
    await page.keyboard.press("Escape");
});

test("color fields accept names, rgb() and hsl(), and flag invalid values", async () => {
    await freshPage();
    await select("#title");
    await openCategory("typography");
    const text = page.locator('#devstyle-panel [data-color-text="color"]');

    await text.fill("rebeccapurple");
    assert.equal(await inline("#title", "color"), "rebeccapurple");
    assert.equal(
        await page.locator('#devstyle-panel [data-color-property="color"]').inputValue(),
        "#663399",
    );

    await text.fill("hsl(0, 100%, 50%)");
    assert.equal(await inline("#title", "color"), "rgb(255, 0, 0)");

    await text.fill("notacolor");
    assert.ok(await text.evaluate((el) => el.classList.contains("is-invalid")));
    assert.equal(await inline("#title", "color"), "rgb(255, 0, 0)");

    // Transparent backgrounds show as "transparent", not black.
    await openCategory("appearance");
    assert.equal(
        await page.locator('#devstyle-panel [data-color-text="backgroundColor"]').inputValue(),
        "transparent",
    );
});

test("page palette offers the site's own colors, and swatches apply them", async () => {
    await freshPage();
    await select("#title");
    await openCategory("appearance");

    const swatches = page.locator(
        '#devstyle-panel [data-swatches="backgroundColor"] [data-swatch]',
    );
    const values = await swatches.evaluateAll((els) => els.map((el) => el.dataset.swatch));

    // .card text is blue and page buttons are red in the fixture.
    assert.ok(values.includes("#0000ff"), values.join(", "));
    assert.ok(values.includes("#ff0000"), values.join(", "));
    // DevStyle's own dark panel colors are not part of the page palette.
    assert.ok(!values.includes("#18181b"), values.join(", "));

    await page
        .locator('#devstyle-panel [data-swatches="backgroundColor"] [data-swatch="#0000ff"]')
        .click();
    assert.equal(await inline("#title", "background-color"), "rgb(0, 0, 255)");
    assert.ok(await page.locator('[data-eyedropper="backgroundColor"]').isVisible());
});

test("contrast checker shows the ratio and fixes failing text", async () => {
    await freshPage();
    await select("#title");
    await openCategory("typography");

    const contrast = page.locator("#devstyle-contrast");
    assert.match(await contrast.innerText(), /21\.00:1/);
    assert.match(await contrast.innerText(), /AA ✓[\s\S]*AAA ✓/);

    await page.locator('#devstyle-panel [data-color-text="color"]').fill("#cccccc");
    assert.match(await contrast.innerText(), /1\.61:1/);
    assert.match(await contrast.innerText(), /AA ✗/);

    // h1 is 32px bold -> large text -> AA needs 3:1.
    await contrast.locator("[data-contrast-fix]").click();
    const ratio = parseFloat((await contrast.innerText()).match(/([\d.]+):1/)[1]);
    assert.ok(ratio >= 3, `ratio ${ratio}`);
    assert.match(await contrast.innerText(), /AA ✓/);
});

// Google Fonts isn't reachable from the test machine, so the extension's
// background worker gets a stand-in fetch: "ok" answers like Google
// (CSS, then a font file from this machine), "blocked" fails like
// being offline. Requested URLs are recorded in self.__fontRequests.
const FONT_FILE = fs
    .readFileSync("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf")
    .toString("base64");

async function fakeGoogleFonts(mode) {
    await worker.evaluate(
        ({ mode, fontFile }) => {
            self.devstyleClearFontCache();
            self.__fontRequests = [];
            const bytes = Uint8Array.from(atob(fontFile), (c) => c.charCodeAt(0));

            self.devstyleFetch = async (url) => {
                self.__fontRequests.push(url);

                if (mode === "blocked") throw new TypeError("Failed to fetch");

                if (url.startsWith("https://fonts.googleapis.com/")) {
                    const css = new URL(url).searchParams
                        .getAll("family")
                        .map((param) => {
                            const [name, axes] = param.split(":");
                            const range = axes?.match(/wght@(\d+)\.\.(\d+)/);
                            return `/* latin */
@font-face { font-family: '${name}'; font-style: normal; font-weight: ${range ? `${range[1]} ${range[2]}` : 400}; src: url(https://fonts.gstatic.com/s/fake/${encodeURIComponent(name)}.ttf) format('truetype'); unicode-range: U+0000-00FF; }`;
                        })
                        .join("\n");
                    return new Response(css, { headers: { "content-type": "text/css" } });
                }

                return new Response(bytes, { headers: { "content-type": "font/ttf" } });
            };
        },
        { mode, fontFile: FONT_FILE },
    );
}

const fontRequests = () => worker.evaluate(() => self.__fontRequests);

const pageHasFont = (family) =>
    page.waitForFunction(
        (f) =>
            [...document.fonts].some(
                (face) => face.family.replace(/"/g, "") === f && face.status === "loaded",
            ),
        family,
        { timeout: 5000 },
    );

test("font picker searches, previews and applies Google Fonts", async () => {
    await fakeGoogleFonts("ok");
    await freshPage();
    await select("#title");
    await openCategory("typography");

    const search = page.locator("#devstyle-font-search");
    await search.click();
    await search.fill("jakarta");

    const options = page.locator("#devstyle-font-list [data-font-index]");
    assert.match(await options.first().innerText(), /Plus Jakarta Sans/);

    // Each option is previewed in its own font.
    assert.match(
        await options
            .first()
            .locator(".devstyle-font-name")
            .evaluate((el) => el.style.fontFamily),
        /Plus Jakarta Sans/,
    );

    await page.keyboard.press("Enter");
    assert.equal(await inline("#title", "font-family"), '"Plus Jakarta Sans", sans-serif');

    // The font is loaded into the page with all its weights.
    await pageHasFont("Plus Jakarta Sans");
    assert.ok(
        (await fontRequests()).includes(
            "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@200..800&display=swap",
        ),
    );

    // Copy CSS starts with the @import for the font.
    await copyClick("#devstyle-copy");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(
        copied,
        /^@import url\("https:\/\/fonts\.googleapis\.com\/css2\?family=Plus\+Jakarta\+Sans:wght@200\.\.800&display=swap"\);\n\n/,
    );
    assert.match(copied, /font-family: "Plus Jakarta Sans", sans-serif;/);

    // The field also offers the <link> tag.
    await openTab("edit");
    await page.locator('[data-font-copy="link"]').click();
    assert.match(
        await page.evaluate(() => navigator.clipboard.readText()),
        /^<link href="https:\/\/fonts\.googleapis\.com\/css2\?family=Plus\+Jakarta\+Sans/,
    );
    assert.equal(await page.locator("#devstyle-font-warning").isVisible(), false);
});

test("font picker lists page and system fonts, filters by category, and accepts custom names", async () => {
    await fakeGoogleFonts("ok");
    await freshPage();
    await select("#title");
    await openCategory("typography");

    const search = page.locator("#devstyle-font-search");
    await search.click();
    const groups = await page.locator(".devstyle-font-group").allTextContents();
    assert.deepEqual(
        groups.map((g) => g.trim()),
        ["On this page", "Google Fonts", "System"],
    );

    await search.fill("mono");
    const names = await page.locator("#devstyle-font-list .devstyle-font-name").allInnerTexts();
    assert.ok(names.includes("JetBrains Mono") && names.includes("Fira Code"), names.join(", "));

    await search.fill("My Brand Font");
    const last = page.locator("#devstyle-font-list [data-font-index]").last();
    assert.match(await last.innerText(), /Use “My Brand Font”/);
    await last.click();
    assert.equal(await inline("#title", "font-family"), '"My Brand Font"');

    // Esc puts back the current font name.
    await search.click();
    await search.fill("xyz");
    await page.keyboard.press("Escape");
    assert.equal(await search.inputValue(), "My Brand Font");
});

test("all ~1,900 Google Fonts are searchable, and unknown names are checked with Google", async () => {
    await fakeGoogleFonts("ok");
    await freshPage();
    await select("#title");
    await openCategory("typography");

    const search = page.locator("#devstyle-font-search");
    await search.click();

    // Empty search: popular fonts first, then a "more" note.
    const first = await page.locator("#devstyle-font-list .devstyle-font-name").nth(1).innerText();
    assert.equal(first, "Inter");
    assert.match(
        await page.locator(".devstyle-font-more").innerText(),
        /\+ 1,8\d\d more Google Fonts/,
    );

    // A font that is not in the popular list, with its real weights.
    await search.fill("nunito sa");
    const option = page.locator("#devstyle-font-list [data-font-index]").first();
    assert.match(await option.innerText(), /Nunito Sans/);
    await page.keyboard.press("Enter");
    await pageHasFont("Nunito Sans");
    assert.ok(
        (await fontRequests()).some((url) => /family=Nunito\+Sans:wght@200\.\.1000/.test(url)),
    );

    // Names that start with the search rank first.
    await search.click();
    await search.fill("rob");
    assert.equal(
        await page.locator("#devstyle-font-list .devstyle-font-name").first().innerText(),
        "Roboto",
    );

    // Only rows scrolled into view are previewed, each as a tiny text= subset,
    // under its own family name so it never replaces the real font.
    await pageHasFont("DevStyle Preview Roboto");
    const previews = (await fontRequests()).filter((url) => url.includes("&text="));
    assert.ok(previews.length > 0 && previews.length < 40, `${previews.length} previews`);

    // A name missing from the catalog is looked up on Google and loaded.
    await search.fill("Brand New Sans");
    await page.locator("#devstyle-font-list [data-font-index]").last().click();
    await page.locator('[data-font-copy="link"]').waitFor();
    await pageHasFont("Brand New Sans");
    await copyClick("#devstyle-copy");
    assert.match(
        await page.evaluate(() => navigator.clipboard.readText()),
        /^@import url\("https:\/\/fonts\.googleapis\.com\/css2\?family=Brand\+New\+Sans&display=swap"\);/,
    );
});

test("font picker warns when a font can't be downloaded", async () => {
    await fakeGoogleFonts("blocked");
    await freshPage();
    await select("#title");
    await openCategory("typography");
    await page.locator("#devstyle-font-search").click();
    await page.locator("#devstyle-font-search").fill("Lora");
    await page.keyboard.press("Enter");

    const warning = page.locator("#devstyle-font-warning");
    await warning.waitFor();
    assert.match(await warning.innerText(), /Couldn't download Lora/);
    // The style is still applied, so it can be copied.
    assert.match(await inline("#title", "font-family"), /^"?Lora"?, serif$/);
});

test("Google Fonts work on sites with a strict Content-Security-Policy, without console errors", async () => {
    await fakeGoogleFonts("ok");
    await freshPage();
    const cspErrors = [];
    page.on("console", (m) => {
        if (/Content Security Policy/i.test(m.text())) cspErrors.push(m.text());
    });
    await page.goto(new URL("/csp", url).href);

    await select("#title");
    await openCategory("typography");
    await page.locator("#devstyle-font-search").click();
    await page.locator("#devstyle-font-search").fill("Inter");
    await page.keyboard.press("Enter");

    await pageHasFont("Inter");
    // The panel still works under CSP, previews included.
    await pageHasFont("DevStyle Preview Inter");
    assert.equal(await page.locator("#devstyle-font-warning").isVisible(), false);
    assert.deepEqual(cspErrors, []);
});

// ---------------------------------------------------------------
// v2.3 features
// ---------------------------------------------------------------

const computed = (selector, prop) =>
    page
        .locator(selector)
        .first()
        .evaluate((el, p) => getComputedStyle(el)[p], prop);

test(":hover edits apply only on hover, can be previewed, undone and exported", async () => {
    await freshPage();
    await select("#cta");
    await openCategory("appearance");

    // Normal state first.
    await page.locator('#devstyle-panel [data-color-text="backgroundColor"]').fill("#2563eb");

    // Then :hover.
    await pickState("hover");
    assert.match(await page.locator("#devstyle-state-note").innerText(), /:hover only/);
    await openCategory("appearance");
    await page.locator('#devstyle-panel [data-color-text="backgroundColor"]').fill("#1d4ed8");

    // The inline (normal) value is unchanged; the hover rule is previewed.
    assert.equal(await inline("#cta", "background-color"), "rgb(37, 99, 235)");
    assert.equal(await computed("#cta", "backgroundColor"), "rgb(29, 78, 216)");

    // Back to Normal: preview off, normal look again.
    await pickState("normal");
    assert.equal(await computed("#cta", "backgroundColor"), "rgb(37, 99, 235)");
    assert.ok(
        await page
            .locator('[data-edit-state="hover"]')
            .evaluate((el) => el.classList.contains("has-changes")),
    );

    // A real hover shows it.
    await page.locator("#cta").hover();
    assert.equal(await computed("#cta", "backgroundColor"), "rgb(29, 78, 216)");
    await page.mouse.move(5, 700);

    // CSS export has both rules.
    await copyClick("#devstyle-copy");
    const css = await clipboard();
    assert.match(css, /#cta \{\n {4}background-color: #2563eb;\n\}/);
    assert.match(css, /#cta:hover \{\n {4}background-color: #1d4ed8;\n\}/);

    // Tailwind uses the hover: variant.
    await formatClick("tailwind");
    await copyClick("#devstyle-copy");
    assert.equal(await clipboard(), "bg-blue-600 hover:bg-blue-700");
    await formatClick("css");

    // The Changes list shows the state; undo removes the hover edit.
    await openCategory("changes");
    assert.match(await page.locator("#devstyle-changes-list").innerText(), /:hover/);
    await page.locator('[data-reset-state="hover"]').click();
    await page.locator("#cta").hover();
    assert.equal(await computed("#cta", "backgroundColor"), "rgb(37, 99, 235)");
    await page.locator("#devstyle-undo").click();
    await page.locator("#cta").hover();
    assert.equal(await computed("#cta", "backgroundColor"), "rgb(29, 78, 216)");
    await page.mouse.move(5, 700);
});

test(":focus edits, state resets on a new element, and states are saved", async () => {
    await freshPage();
    await select("#pageInput");
    await pickState("focus");
    await openCategory("border");
    await page.locator('#devstyle-panel [data-color-text="borderColor"]').fill("#22c55e");

    await page.locator("#pageInput").focus();
    assert.equal(await computed("#pageInput", "borderTopColor"), "rgb(34, 197, 94)");

    // Picking another element starts in Normal.
    await page.locator(".devstyle-brand").click();
    await page.keyboard.press("h");
    await page.locator("#title").click();
    await page.locator("#devstyle-panel").waitFor();
    assert.equal(
        await page.locator('[data-edit-state="normal"]').getAttribute("aria-pressed"),
        "true",
    );

    // Saved and re-applied after reload.
    await page.waitForTimeout(700);
    await freshPage({ keepStorage: true });
    await startInspector(worker, page);
    await page.locator('#devstyle-saved-banner [data-saved-action="apply"]').click();
    await page.keyboard.press("Escape");
    await page.locator("#pageInput").focus();
    assert.equal(await computed("#pageInput", "borderTopColor"), "rgb(34, 197, 94)");
});

test("shadow builder: presets, layers, sliders, inset, undo and Tailwind export", async () => {
    await freshPage();
    await select(".card");
    await openCategory("effects");

    await page.locator('[data-shadow-preset="card"]').click();
    assert.equal(
        await computed(".card", "boxShadow"),
        "rgba(0, 0, 0, 0.1) 0px 4px 6px -1px, rgba(0, 0, 0, 0.1) 0px 2px 4px -2px",
    );
    assert.equal(await page.locator("[data-shadow-layer]").count(), 2);

    // Matches Tailwind's shadow-md.
    await formatClick("tailwind");
    await copyClick("#devstyle-copy");
    assert.equal(await clipboard(), "shadow-md");
    await formatClick("css");
    await openTab("edit");

    // Edit layer 1 with the number box; the slider follows.
    const layer = page.locator('[data-shadow-layer="0"]');
    await layer.locator('input[type="number"][data-shadow-key="blur"]').fill("30");
    assert.equal(
        await layer.locator('input[type="range"][data-shadow-key="blur"]').inputValue(),
        "30",
    );
    assert.match(await computed(".card", "boxShadow"), /^rgba\(0, 0, 0, 0\.1\) 0px 4px 30px -1px/);

    await layer.locator("[data-shadow-inset]").check();
    assert.match(await computed(".card", "boxShadow"), /30px -1px inset/);

    // Remove a layer, add one back (max 3).
    await page.locator('[data-shadow-layer="1"] [data-shadow-remove]').click();
    assert.equal(await page.locator("[data-shadow-layer]").count(), 1);
    await page.locator("#devstyle-shadow-add").click();
    await page.locator("#devstyle-shadow-add").click();
    assert.ok(await page.locator("#devstyle-shadow-add").isDisabled());

    // Undo goes back step by step, and the editor shows the restored layers.
    await page.locator('[data-shadow-preset="none"]').click();
    assert.equal(await computed(".card", "boxShadow"), "none");
    await page.locator("#devstyle-undo").click();
    assert.equal(await page.locator("[data-shadow-layer]").count(), 3);
});

test("measure tool: Alt+hover distances, own spacing, Alt+click to pin, Esc to clear", async () => {
    await freshPage();
    await select("#title");
    await page.locator(".devstyle-brand").click();

    const rect = (sel) =>
        page
            .locator(sel)
            .first()
            .evaluate((el) => el.getBoundingClientRect().toJSON());
    const title = await rect("#title");
    const card = await rect(".card");
    const labels = () => page.locator("#devstyle-measure .devstyle-measure-label").allInnerTexts();

    // Hover the card with Alt: the vertical gap between the two.
    await page.mouse.move(card.left + 150, card.top + 5);
    await page.keyboard.down("Alt");
    await page.mouse.move(card.left + 160, card.top + 6);
    const gap = Math.round((card.top - title.bottom) * 10) / 10;
    assert.ok((await labels()).includes(String(gap)), `${await labels()} vs ${gap}`);

    // Hover the selected element itself: its margin and size.
    await page.mouse.move(title.left + 5, title.top + 5);
    const own = await labels();
    assert.ok(
        own.some((l) => /×/.test(l)),
        own.join(" | "),
    );
    assert.ok(own.includes(String(gap)), "h1 margin-bottom shown");

    // Releasing Alt clears it.
    await page.keyboard.up("Alt");
    assert.equal(await page.locator("#devstyle-measure").count(), 0);

    // Alt+click pins it; links don't navigate.
    await page.keyboard.down("Alt");
    await page.mouse.move(card.left + 150, card.top + 5);
    const ctaBox = await rect("#cta");
    await page.mouse.click(ctaBox.left + 5, ctaBox.top + 5);
    await page.keyboard.up("Alt");
    assert.equal(await page.locator("#devstyle-measure.is-pinned").count(), 1);
    assert.equal(await page.evaluate(() => location.hash), "");

    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#devstyle-measure").count(), 0);

    // Not active while picking an element.
    await page.keyboard.press("h");
    await page.keyboard.down("Alt");
    await page.mouse.move(card.left + 150, card.top + 5);
    assert.equal(await page.locator("#devstyle-measure").count(), 0);
    await page.keyboard.up("Alt");
    await page.keyboard.press("Escape");
});

// ---------------------------------------------------------------
// v2.4 UI
// ---------------------------------------------------------------

test("inspect mode shows the DevStyle badge and a label on the hovered element", async () => {
    await freshPage();
    await startInspector(worker, page);

    const badge = page.locator("#devstyle-inspect-badge");
    await badge.waitFor();
    assert.match(await badge.innerText(), /DevStyle[\s\S]*Click an element/);
    assert.equal(await badge.locator("svg.devstyle-logo").count(), 1);

    await page.locator(".card").hover({ position: { x: 150, y: 5 } });
    assert.match(
        await page.locator("#devstyle-highlight-label").innerText(),
        /div\.card[\s\S]*\d+ × \d+/,
    );

    await page.keyboard.press("Escape");
    assert.equal(await badge.count(), 0);
});

test("theme follows the system, cycles auto → light → dark, and is remembered", async () => {
    await freshPage();
    await page.emulateMedia({ colorScheme: "light" });
    await select("#title");

    const theme = () => page.evaluate(() => document.querySelector("devstyle-root").dataset.theme);
    assert.equal(await theme(), "light");

    await page.locator("#devstyle-theme").click(); // light
    assert.equal(await theme(), "light");
    await page.locator("#devstyle-theme").click(); // dark
    assert.equal(await theme(), "dark");
    assert.match(await page.locator("#devstyle-theme").getAttribute("title"), /dark/);

    // Panel colors come from the theme tokens.
    const bg = await page
        .locator("#devstyle-panel")
        .evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.equal(bg, "rgb(30, 30, 33)");

    await freshPage({ keepStorage: true });
    await select("#title");
    assert.equal(await theme(), "dark");
    await page.emulateMedia({ colorScheme: "dark" });
});

test("drag a number label to change the value; Shift+arrow steps by 10", async () => {
    await freshPage();
    await select(".card");
    await openCategory("layout");

    const field = page.locator('#devstyle-panel input[data-property="width"]');
    const label = field.locator("xpath=ancestor::div[contains(@class,'devstyle-field')]/label");

    // Let the panel and section open animations finish first.
    await page.waitForTimeout(300);
    const box = await label.boundingBox();
    await page.mouse.move(box.x + 10, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 30, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();

    // 20px of drag = +10 (2px per step), from 200px.
    assert.equal(await inline(".card", "width"), "210px");

    // The whole drag is one undo step.
    await page.locator("#devstyle-undo").click();
    assert.equal(await inline(".card", "width"), "");
    await page.locator("#devstyle-redo").click();
    assert.equal(await inline(".card", "width"), "210px");

    await field.focus();
    await page.keyboard.press("Shift+ArrowUp");
    assert.equal(await inline(".card", "width"), "220px");
});

test("copy buttons confirm with a check", async () => {
    await freshPage();
    await select("#title");
    await openCategory("layout");
    await setNumber("width", 300);
    await copyClick("#devstyle-copy");
    await page.locator("#devstyle-copy.is-done", { hasText: "Copied" }).waitFor({ timeout: 1000 });
    await page
        .locator("#devstyle-copy:not(.is-done)", { hasText: "Copy CSS" })
        .waitFor({ timeout: 3000 });
});

// ---------- v2.5: text, HTML, hide/remove, code, assets ----------

const text = (selector) => page.locator(selector).first().innerText();

test("double-click edits text, with undo and redo", async () => {
    await freshPage();
    await select(".card");
    await page.locator(".card .a").dblclick();
    await page.keyboard.type("Hello");
    await page.keyboard.press("Enter");
    assert.equal(await text(".card .a"), "Hello");
    assert.equal(await page.locator(".card .a").getAttribute("contenteditable"), null);

    await page.keyboard.press("Control+z");
    assert.equal(await text(".card .a"), "One");
    await page.keyboard.press("Control+Shift+z");
    assert.equal(await text(".card .a"), "Hello");

    // Esc cancels an edit.
    await page.locator(".card .b").dblclick();
    await page.keyboard.type("Nope");
    await page.keyboard.press("Escape");
    assert.equal(await text(".card .b"), "Two");
    assert.ok(await page.locator("#devstyle-panel").isVisible());
});

test("the Text button edits the selected element", async () => {
    await freshPage();
    await select("#title");
    await moreMenu("#devstyle-edit-text");
    await page.keyboard.type("New title");
    await page.keyboard.press("Enter");
    assert.equal(await text("#title"), "New title");
    await openCategory("changes");
    assert.match(await page.locator("#devstyle-changes-list").innerText(), /text \/ HTML edited/);
    await page.locator("[data-reset-dom]").click();
    assert.equal(await text("#title"), "Hello DevStyle");
});

test("HTML editor applies markup, keeps styles tracked and undoes", async () => {
    await freshPage();
    await select(".card");
    await openCode("html");
    const code = page.locator("#devstyle-html-code");
    assert.match(await code.inputValue(), /^<div class="card" style="color: rgb\(0, 0, 255\);">/);

    await code.fill('<div class="card featured" style="color: rgb(255, 0, 0);"><b>Bold</b></div>');
    await page.locator("#devstyle-html-apply").click();
    assert.equal(await page.locator(".card").getAttribute("class"), "card featured");
    assert.equal(await page.locator(".card").innerHTML(), "<b>Bold</b>");
    assert.equal(await inline(".card", "color"), "rgb(255, 0, 0)");

    await page.keyboard.press("Control+z");
    await page.keyboard.press("Control+z");
    assert.equal(await page.locator(".card").getAttribute("class"), "card");
    assert.match(await page.locator(".card").innerHTML(), /One/);
});

test("HTML editor can change the tag and rejects two outer elements", async () => {
    await freshPage();
    await select("#title");
    await openCode("html");
    const code = page.locator("#devstyle-html-code");

    await code.fill("<p>a</p><p>b</p>");
    await page.locator("#devstyle-html-apply").click();
    assert.match(await status(), /exactly one outer element/);

    await code.fill('<h2 id="title">Smaller</h2>');
    await page.locator("#devstyle-html-apply").click();
    assert.equal(await page.locator("#title").evaluate((el) => el.tagName), "H2");
    assert.match(await page.locator("#devstyle-selected-element").innerText(), /h2/);

    await page.keyboard.press("Control+z");
    assert.equal(await page.locator("#title").evaluate((el) => el.tagName), "H1");
});

test("hide, show again from the hidden list, remove and put back", async () => {
    await freshPage();
    await select(".intro");
    await page.locator("#devstyle-hide-element").click();
    assert.equal(await page.locator(".intro").first().isVisible(), false);
    assert.equal(await page.locator("#devstyle-hide-element").getAttribute("aria-pressed"), "true");

    await openCategory("hidden");
    assert.match(await page.locator("#devstyle-hidden-list").innerText(), /HIDDEN[\s\S]*p/i);
    await page.locator("[data-hidden-toggle]").click();
    assert.equal(await page.locator(".intro").first().isVisible(), true);

    await moreMenu("#devstyle-remove-element");
    assert.equal(await page.locator(".intro").count(), 1);
    // The panel moves on to the parent.
    assert.match(await page.locator("#devstyle-selected-element").innerText(), /body/);
    await openCategory("hidden");
    assert.match(await page.locator("#devstyle-hidden-list").innerText(), /REMOVED/i);

    await page.locator("#devstyle-show-all").click();
    assert.equal(await page.locator(".intro").count(), 2);
    assert.equal(
        await page
            .locator("p.intro")
            .first()
            .evaluate((el) => el.nextElementSibling.textContent),
        "Para two",
    );
});

test("code editor: element CSS applies live and is undoable", async () => {
    await freshPage();
    await select("#title");
    await openCode("styles");
    const code = page.locator("#devstyle-css-code");
    await code.fill("letter-spacing: 4px;\nbackground: rgb(1, 2, 3) !important;");
    await page.waitForTimeout(600);
    assert.equal(await inline("#title", "letter-spacing"), "4px");
    assert.equal(
        await page.locator("#title").evaluate((el) => el.style.getPropertyPriority("background")),
        "important",
    );

    await code.fill("letter-spacing: 4px;");
    await page.waitForTimeout(600);
    assert.equal(await inline("#title", "background"), "");

    await page.locator("#devstyle-undo").click();
    assert.equal(await inline("#title", "background"), "rgb(1, 2, 3)");
});

test("code editor: whole-page CSS applies, is copied and saved", async () => {
    await freshPage();
    await select("#title");
    await openCode("styles");
    await page.locator('[data-code-scope="page"]').click();
    await page.locator("#devstyle-css-code").fill(".intro { color: rgb(0, 128, 0); }");
    await page.waitForTimeout(700);
    assert.equal(
        await page
            .locator(".intro")
            .first()
            .evaluate((el) => getComputedStyle(el).color),
        "rgb(0, 128, 0)",
    );

    await copyClick("#devstyle-copy-all");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(copied, /Page CSS[\s\S]*\.intro \{ color: rgb\(0, 128, 0\); \}/);

    await page.waitForTimeout(600);
    await page.reload();
    await startInspector(worker, page);
    await page.locator("#devstyle-saved-banner [data-saved-action=apply]").click();
    assert.equal(
        await page
            .locator(".intro")
            .first()
            .evaluate((el) => getComputedStyle(el).color),
        "rgb(0, 128, 0)",
    );
});

test("text edits and removed elements are saved and re-applied", async () => {
    await freshPage();
    await select("#title");
    await moreMenu("#devstyle-edit-text");
    await page.keyboard.type("Saved title");
    await page.keyboard.press("Enter");
    await page.locator("#devstyle-pick").click();
    await page.locator("#cta").click();
    await moreMenu("#devstyle-remove-element");
    await page.waitForTimeout(700);

    await page.reload();
    await startInspector(worker, page);
    const banner = page.locator("#devstyle-saved-banner");
    assert.match(await banner.innerText(), /2 saved changes/);
    await banner.locator("[data-saved-action=apply]").click();
    assert.equal(await text("#title"), "Saved title");
    assert.equal(await page.locator("#cta").count(), 0);
});

test("assets dialog lists page files and downloads a ZIP", async () => {
    await freshPage();
    await select("#title");
    await exportClick("#devstyle-open-assets");
    const names = await page.locator(".devstyle-asset-name").allInnerTexts();
    assert.ok(names.includes("pic.svg"), names.join());
    assert.ok(names.includes("bg.svg"), names.join());
    assert.ok(
        names.some((n) => /^logo-\d+\.svg$/.test(n)),
        names.join(),
    );

    const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.locator("#devstyle-assets-zip").click(),
    ]);
    assert.match(download.suggestedFilename(), /assets\.zip$/);
    const bytes = fs.readFileSync(await download.path());
    assert.equal(bytes.subarray(0, 2).toString(), "PK");
    const listing = bytes.toString("latin1");
    assert.match(listing, /svg\/pic\.svg/);
    assert.match(listing, /svg\/bg\.svg/);
    assert.match(
        await page.locator("#devstyle-assets-note").innerText(),
        /Saved .*assets\.zip · 3 files/,
    );

    // One file downloads as itself.
    const [single] = await Promise.all([
        page.waitForEvent("download"),
        page
            .locator(".devstyle-asset", { hasText: "pic.svg" })
            .locator("[data-asset-download]")
            .click(),
    ]);
    assert.equal(single.suggestedFilename(), "pic.svg");
    assert.match(fs.readFileSync(await single.path(), "utf8"), /<rect/);

    await page.keyboard.press("Escape");
});

// ---------- v2.6: tabs, Bootstrap, Export ----------

test("Bootstrap export turns changes into utility classes", async () => {
    await freshPage();
    await select(".card");
    await openCode("styles");
    await page
        .locator("#devstyle-css-code")
        .fill(
            "display: flex;\njustify-content: space-between;\npadding: 16px;\nfont-weight: 700;\nborder-radius: 999px;\nletter-spacing: 2px;",
        );
    await page.waitForTimeout(600);

    await formatClick("bootstrap");
    await copyClick("#devstyle-copy");
    const copied = await clipboard();
    const [classLine, styleLine] = copied.split("\n");
    assert.deepEqual(
        classLine
            .replace(/^class="|"$/g, "")
            .split(" ")
            .sort(),
        ["d-flex", "fw-bold", "justify-content-between", "p-3", "rounded-pill"],
    );
    assert.equal(styleLine, 'style="letter-spacing: 2px"');

    await formatClick("css");
});

test("Code tab shows converted code per format, read-only except CSS", async () => {
    await freshPage();
    await select("#title");
    await openCategory("layout");
    await setNumber("width", 256);

    await openCode("styles");
    assert.ok(await page.locator("#devstyle-css-code").isVisible());

    await page.locator('[data-export-format="tailwind"]').click();
    assert.equal(await page.locator("#devstyle-css-code").count(), 0);
    assert.equal((await page.locator("#devstyle-code-output").innerText()).trim(), "w-64");

    await page.locator('[data-code-scope="all"]').click();
    assert.match(await page.locator("#devstyle-code-output").innerText(), /#title \*\/\nw-64/);

    await page.locator("#devstyle-code-copy").click();
    assert.match(await clipboard(), /w-64/);

    await page.locator('[data-export-format="css"]').click();
    assert.ok(await page.locator("#devstyle-css-code").isVisible());
});

test("state menu: picking :hover marks the pill and back to Normal", async () => {
    await freshPage();
    await select("#cta");
    await pickState("hover");
    assert.equal((await page.locator("#devstyle-state-current").innerText()).trim(), ":hover");
    assert.ok(
        await page
            .locator("#devstyle-state-toggle")
            .evaluate((el) => el.classList.contains("is-state")),
    );
    await pickState("normal");
    assert.equal((await page.locator("#devstyle-state-current").innerText()).trim(), "Normal");
});

test("Export tab downloads the selected element's assets or all page assets", async () => {
    await freshPage();
    await select("#media");
    await openTab("export");
    await page.locator("#devstyle-export-selection:not([disabled])").waitFor();
    assert.equal(
        await page.locator("#devstyle-export-selection-count").innerText(),
        "3 files inside",
    );
    assert.match(await page.locator("#devstyle-export-all-count").innerText(), /^3 files · ZIP$/);
    assert.match(await page.locator("#devstyle-export-svgs").innerText(), /SVGs\s*3/);

    const [zip] = await Promise.all([
        page.waitForEvent("download"),
        page.locator("#devstyle-export-selection").click(),
    ]);
    assert.match(zip.suggestedFilename(), /-element\.zip$/);
    assert.match(fs.readFileSync(await zip.path()).toString("latin1"), /svg\/pic\.svg/);

    const [all] = await Promise.all([
        page.waitForEvent("download"),
        page.locator("#devstyle-export-all").click(),
    ]);
    assert.match(all.suggestedFilename(), /-assets\.zip$/);

    // Nothing inside a heading.
    await page.locator("#devstyle-pick").click();
    await page.locator("#title").click();
    await openTab("export");
    await page.waitForTimeout(300);
    assert.equal(await page.locator("#devstyle-export-selection").isDisabled(), true);
    assert.equal(
        await page.locator("#devstyle-export-selection-count").innerText(),
        "No images or SVGs inside",
    );
});

// ---------- v2.7: Edit controls ----------

test("text controls: decoration, case, align and italic buttons", async () => {
    await freshPage();
    await select("#title");
    await openCategory("typography");
    await page
        .locator('[data-seg-property="textDecorationLine"][data-seg-value="underline"]')
        .click();
    await page.locator('[data-seg-property="textTransform"][data-seg-value="uppercase"]').click();
    await page.locator('[data-seg-property="textAlign"][data-seg-value="center"]').click();
    await page.locator("#devstyle-italic").click();

    assert.equal(await inline("#title", "text-decoration-line"), "underline");
    assert.equal(await inline("#title", "text-transform"), "uppercase");
    assert.equal(await inline("#title", "text-align"), "center");
    assert.equal(await inline("#title", "font-style"), "italic");
    assert.equal(
        await page
            .locator('[data-seg-property="textAlign"][data-seg-value="center"]')
            .getAttribute("aria-pressed"),
        "true",
    );

    // Search finds them by their old names too.
    await page.locator("#devstyle-search-input").fill("letter spacing");
    assert.ok(await page.locator('[data-property-name^="letter spacing"]').isVisible());
    await page.locator("#devstyle-search-input").fill("");
});

test("opacity slider and filter presets", async () => {
    await freshPage();
    await select(".card");
    await openCategory("appearance");
    await page.locator('input[data-range-property="opacity"]').fill("0.4");
    assert.equal(await inline(".card", "opacity"), "0.4");
    assert.equal(
        await page
            .locator('#devstyle-panel input[type="number"][data-property="opacity"]')
            .inputValue(),
        "0.4",
    );

    await page.locator('[data-filter-preset="gray"]').click();
    assert.equal(await inline(".card", "filter"), "grayscale(1)");
    await page.locator('[data-filter-preset="none"]').click();
    assert.equal(await inline(".card", "filter"), "none");
});

test("border: one side at a time, and width gives a style", async () => {
    await freshPage();
    await select("#title");
    await openCategory("border");
    await page.locator('[data-border-side="left"]').click();
    await page.locator('#devstyle-panel input[data-property="borderLeftWidth"]').fill("4");
    await page.locator('#devstyle-panel [data-color-text="borderLeftColor"]').fill("#ef4444");
    assert.equal(await inline("#title", "border-left-width"), "4px");
    assert.equal(await inline("#title", "border-left-style"), "solid");
    assert.equal(await inline("#title", "border-left-color"), "rgb(239, 68, 68)");
    assert.equal(await inline("#title", "border-top-width"), "");

    await page.locator('[data-border-side="all"]').click();
    await setNumber("borderRadius", 10);
    assert.equal(await inline("#title", "border-radius"), "10px");
});

test("More properties: edit a value and add a new property", async () => {
    await freshPage();
    await select(".card");
    await openCategory("more");
    const cursor = page.locator('#devstyle-panel input[data-property="cursor"]');
    if (!(await cursor.count())) await page.locator("#devstyle-more-toggle").click();
    await page.locator('#devstyle-panel input[data-property="cursor"]').fill("pointer");
    assert.equal(await inline(".card", "cursor"), "pointer");

    await page.locator("#devstyle-add-prop-name").fill("outline-offset");
    await page.locator("#devstyle-add-prop-value").fill("bogus value");
    await page.locator("#devstyle-add-prop-value").press("Enter");
    assert.match(await status(), /isn't valid CSS/);

    await page.locator("#devstyle-add-prop-value").fill("6px");
    await page.locator("#devstyle-add-prop-value").press("Enter");
    assert.equal(await inline(".card", "outline-offset"), "6px");
    assert.ok(
        await page.locator(".devstyle-more-row.is-set", { hasText: "outline-offset" }).isVisible(),
    );
});

// ---------- v2.7: full page image, design system ----------

test("Export: full page image downloads one tall PNG", async () => {
    await freshPage();
    await page.evaluate(() => (document.body.style.minHeight = "2400px"));
    await select("#title");
    await openTab("export");
    const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 60000 }),
        page.locator("#devstyle-export-screenshot").click(),
    ]);
    assert.match(download.suggestedFilename(), /-full-page\.png$/);
    const png = fs.readFileSync(await download.path());
    assert.equal(png.subarray(1, 4).toString(), "PNG");
    const height = png.readUInt32BE(20);
    assert.ok(height >= 2400, `height ${height}`);
    // DevStyle is back after the capture.
    assert.ok(await page.locator("#devstyle-panel").isVisible());
    assert.match(await page.locator("#devstyle-export-note").innerText(), /Saved .*full-page\.png/);
});

test("Export: full page image of an app that scrolls a box, not the page", async () => {
    await freshPage();
    await select("#title");
    // Body fixed to the window, a top bar, and a scroll box with
    // 30 rows of 100px.
    await page.evaluate(() => {
        document.documentElement.style.cssText = "height:100%;overflow:hidden";
        document.body.style.cssText = "margin:0;height:100%;overflow:hidden";
        const bar = Object.assign(document.createElement("div"), { textContent: "Top bar" });
        bar.style.cssText =
            "position:fixed;top:0;left:0;right:0;height:50px;background:#111;color:#fff";
        const box = document.createElement("div");
        box.style.cssText = "position:fixed;top:50px;bottom:0;left:0;right:0;overflow-y:auto";
        for (let i = 0; i < 30; i++) {
            const row = document.createElement("div");
            row.style.cssText = `height:100px;background:${i % 2 ? "#fee2e2" : "#dbeafe"}`;
            box.appendChild(row);
        }
        document.body.append(bar, box);
    });
    await openTab("export");
    const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 90000 }),
        page.locator("#devstyle-export-screenshot").click(),
    ]);
    const png = fs.readFileSync(await download.path());
    const ratio = await page.evaluate(() => devicePixelRatio);
    const height = png.readUInt32BE(20) / ratio;
    // The top bar, then everything in the box, not one screen of it.
    const content = await page.evaluate(() => document.body.lastElementChild.scrollHeight);
    assert.ok(
        height >= 50 + content - 2 && height <= 50 + content + 4,
        `height ${height}, content ${content}`,
    );
});

test("Export: design system as DESIGN.md, ZIP and preview", async () => {
    await freshPage();
    await select("#title");
    await openTab("export");
    await page.locator("#devstyle-design-preview").click();
    await page.locator("#devstyle-design-copy").click();
    const md = await clipboard();
    for (const heading of [
        "## Colors",
        "### Action colors",
        "## Typography",
        "## Spacing",
        "## Shape and depth",
        "## Icons",
        "## Layout and page skeleton",
        "### Page structure",
        "## Components",
        "## Instructions for an AI",
    ]) {
        assert.ok(md.includes(heading), `missing ${heading}`);
    }
    assert.match(md, /\| Display \/ H1 \| .* \| "Hello DevStyle" \|/);

    assert.ok(await page.locator("#devstyle-design .ds-swatch").first().isVisible());
    assert.ok(await page.locator("#devstyle-design .ds-block").first().isVisible());
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#devstyle-design").count(), 0);

    const [zip] = await Promise.all([
        page.waitForEvent("download"),
        page.locator("#devstyle-design-download").click(),
    ]);
    assert.match(zip.suggestedFilename(), /-design-system\.zip$/);
    const listing = fs.readFileSync(await zip.path()).toString("latin1");
    for (const name of ["DESIGN.md", "tokens.json", "variables.css", "tailwind.config.js"]) {
        assert.ok(listing.includes(name), `zip is missing ${name}`);
    }
});

test("no errors were thrown by the page or DevStyle", async () => {
    await page.waitForTimeout(300);
    assert.deepEqual(errors, []);
});
