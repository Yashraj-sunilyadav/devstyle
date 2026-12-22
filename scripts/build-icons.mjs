// Renders the extension icons from the logo SVGs in docs/brand/.
//
//   npm run icons            # Mark 1 (default)
//   npm run icons -- 2       # Mark 2
//
// 16px and 32px use mark-N-small.svg when it exists (fewer details,
// so the toolbar icon stays crisp). Uses Chrome through Playwright,
// so the PNGs match how Chrome draws the SVG.

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const mark = process.argv[2] || "1";
const brand = path.join(root, "docs/brand");
const main = path.join(brand, `mark-${mark}.svg`);
const small = fs.existsSync(path.join(brand, `mark-${mark}-small.svg`))
    ? path.join(brand, `mark-${mark}-small.svg`)
    : main;

if (!fs.existsSync(main)) {
    throw new Error(`No logo at ${path.relative(root, main)}`);
}

const sizes = [
    [16, small],
    [32, small],
    [48, main],
    [128, main],
    [256, main],
];

const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ["--no-sandbox"],
});
const page = await browser.newPage();

for (const [size, file] of sizes) {
    const data = fs.readFileSync(file).toString("base64");

    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
        `<style>html,body{margin:0;background:transparent}</style>
         <img src="data:image/svg+xml;base64,${data}" width="${size}" height="${size}">`,
    );
    // Runs in the browser page.
    // eslint-disable-next-line no-undef
    await page.waitForFunction(() => document.images[0].complete);
    await page.screenshot({
        path: path.join(root, `src/icons/icon${size}.png`),
        omitBackground: true,
    });
}

await browser.close();

console.log(`Icons rendered from Mark ${mark}: ${sizes.map(([s]) => s).join(", ")} px`);
