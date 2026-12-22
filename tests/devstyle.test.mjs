// End-to-end tests: load dist/ in Chrome and drive DevStyle on tests/fixture.html.
// Run with `npm test` (builds first).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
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

async function freshPage() {
    page?.close();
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
        if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(url);
    return page;
}

async function select(selector) {
    await startInspector(worker, page);
    await page.locator(selector).first().click();
    await page.locator("#devstyle-panel").waitFor();
}

async function openCategory(id) {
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

    await page.locator("#devstyle-copy").click();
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

    await page.locator("#devstyle-copy-all").click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(copied, /#title \{\n {4}height: 80px;\n\}/);
    assert.match(copied, /div\.card \{\n {4}width: 222px;\n\}/);
    assert.match(await status(), /Copied 2 rules/);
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

test("no errors were thrown by the page or DevStyle", async () => {
    await page.waitForTimeout(300);
    assert.deepEqual(errors, []);
});
