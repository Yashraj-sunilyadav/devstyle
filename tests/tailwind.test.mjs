// Unit tests for the Tailwind converter. Runs color.js + tailwind.js in a
// small VM context; values are given the way the browser stores inline
// styles (colors as rgb()), so no real DOM is needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const read = (f) => fs.readFileSync(new URL(`../src/content/${f}`, import.meta.url), "utf8");

const context = vm.createContext({ CSS: { supports: () => false } });
vm.runInContext(
    `${read("color.js")}\n${read("shadow.js")}\n${read("tailwind.js")}\nthis.tw = { twClassFor, toTailwindClasses };`,
    context,
);
const { twClassFor, toTailwindClasses } = context.tw;

const cases = [
    // spacing scale
    ["width", "256px", "w-64"],
    ["width", "237px", "w-[237px]"],
    ["width", "100%", "w-full"],
    ["height", "auto", "h-auto"],
    ["margin-top", "16px", "mt-4"],
    ["margin-top", "-8px", "-mt-2"],
    ["padding-left", "1px", "pl-px"],
    ["padding", "10px 20px", "p-[10px_20px]"],
    ["gap", "1.5rem", "gap-6"],
    ["column-gap", "6px", "gap-x-1.5"],
    ["top", "0px", "top-0"],
    // colors
    ["color", "rgb(239, 68, 68)", "text-red-500"],
    ["background-color", "rgb(255, 255, 255)", "bg-white"],
    ["background-color", "rgba(59, 130, 246, 0.5)", "bg-blue-500/50"],
    ["border-color", "rgb(1, 2, 3)", "border-[#010203]"],
    ["background-color", "rgba(0, 0, 0, 0)", "bg-transparent"],
    // typography
    ["font-size", "14px", "text-sm"],
    ["font-size", "13px", "text-[13px]"],
    ["font-weight", "600", "font-semibold"],
    ["line-height", "24px", "leading-6"],
    ["text-align", "center", "text-center"],
    ["letter-spacing", "2px", "tracking-[2px]"],
    // borders & effects
    ["border-radius", "8px", "rounded-lg"],
    ["border-radius", "4px", "rounded"],
    ["border-radius", "9999px", "rounded-full"],
    ["border-width", "1px", "border"],
    ["border-width", "2px", "border-2"],
    ["border-style", "dashed", "border-dashed"],
    ["opacity", "0.5", "opacity-50"],
    ["opacity", "0.33", "opacity-[0.33]"],
    ["z-index", "10", "z-10"],
    ["z-index", "999", "z-[999]"],
    // layout keywords
    ["display", "none", "hidden"],
    ["display", "flex", "flex"],
    ["position", "relative", "relative"],
    ["flex-direction", "column", "flex-col"],
    ["justify-content", "space-between", "justify-between"],
    ["align-items", "center", "items-center"],
    ["grid-template-columns", "repeat(3, minmax(0, 1fr))", "grid-cols-3"],
    ["grid-template-columns", "100px 1fr", "grid-cols-[100px_1fr]"],
    // shadows: Tailwind presets by value, otherwise arbitrary
    [
        "box-shadow",
        "rgba(0, 0, 0, 0.1) 0px 4px 6px -1px, rgba(0, 0, 0, 0.1) 0px 2px 4px -2px",
        "shadow-md",
    ],
    ["box-shadow", "rgba(0, 0, 0, 0.05) 0px 2px 4px 0px inset", "shadow-inner"],
    ["box-shadow", "none", "shadow-none"],
    [
        "box-shadow",
        "0px 4px 12px 0px rgba(0, 0, 0, 0.15)",
        "shadow-[0px_4px_12px_0px_rgba(0,0,0,0.15)]",
    ],
    // anything else becomes an arbitrary property
    ["cursor", "pointer", "[cursor:pointer]"],
];

for (const [prop, value, expected] of cases) {
    test(`${prop}: ${value} -> ${expected}`, () => {
        assert.equal(twClassFor(prop, value), expected);
    });
}

test("!important becomes the ! prefix and empty values are skipped", () => {
    assert.equal(
        toTailwindClasses([
            { prop: "width", value: "16px", priority: "important" },
            { prop: "color", value: "", priority: "" },
            { prop: "margin-left", value: "-4px", priority: "important" },
        ]),
        "!w-4 !-ml-1",
    );
});
