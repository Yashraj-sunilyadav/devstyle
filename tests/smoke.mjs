import { startServer, launch, startInspector } from "./harness.mjs";
const { server, url } = await startServer();
const { context, worker } = await launch();
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(url);
await page.waitForTimeout(500);
await startInspector(worker, page);
await page.click("#title");
await page.waitForSelector("#devstyle-panel");
console.log(
    "panel open; name:",
    (await page.locator("#devstyle-selected-element").innerText()).trim(),
);
await page.screenshot({ path: "/tmp/smoke.png" });
console.log("errors:", errors);
await context.close();
server.close();
