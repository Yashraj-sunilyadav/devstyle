// Shared helpers: serve the fixture page, launch Chrome with dist/ loaded.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

export async function startServer() {
    const html = fs.readFileSync(path.join(root, "tests/fixture.html"));
    const server = http.createServer((req, res) => {
        if (req.url.startsWith("/assets/")) {
            const color = req.url.includes("bg") ? "#f59e0b" : "#10b981";
            res.writeHead(200, { "content-type": "image/svg+xml" });
            res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="${color}"/></svg>`);
            return;
        }

        const headers = { "content-type": "text/html" };

        // Same kind of policy as GitHub: fonts only from this site.
        if (req.url.startsWith("/csp")) {
            headers["content-security-policy"] =
                "default-src 'self'; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'";
        }

        res.writeHead(200, headers);
        res.end(html);
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    return { server, url: `http://127.0.0.1:${server.address().port}/` };
}

export async function launch() {
    const dist = path.join(root, "dist");
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "devstyle-"));
    const context = await chromium.launchPersistentContext(userDataDir, {
        executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
        headless: false,
        args: [
            `--disable-extensions-except=${dist}`,
            `--load-extension=${dist}`,
            "--no-sandbox",
            "--headless=new",
        ],
        ignoreDefaultArgs: ["--disable-extensions"],
        permissions: ["clipboard-read", "clipboard-write"],
    });
    let [worker] = context.serviceWorkers();
    if (!worker) worker = await context.waitForEvent("serviceworker");
    return { context, worker };
}

// Same thing the toolbar button / Ctrl+Shift+E does.
export async function startInspector(worker, page) {
    await page.bringToFront();
    return worker.evaluate(async () => {
        const tabs = await chrome.tabs.query({ active: true });
        const tab = tabs.find((t) => !t.url || !t.url.startsWith("chrome")) || tabs[0];
        return self.devstyleStart(tab.id);
    });
}
