import js from "@eslint/js";
import globals from "globals";

export default [
    {
        ignores: ["node_modules/**", "test-results/**"],
    },
    js.configs.recommended,
    {
        files: ["src/**/*.js", "dist/**/*.js"],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: "script",
            globals: { ...globals.browser, chrome: "readonly" },
        },
        rules: {
            "no-unused-vars": ["warn", { args: "none" }],
        },
    },
    {
        // The content files share one scope once built, so names defined in
        // another file look undefined here. dist/content.js is linted with
        // no-undef on, which catches real missing names.
        files: ["src/content/**/*.js"],
        rules: { "no-undef": "off", "no-unused-vars": "off" },
    },
    {
        files: ["scripts/**/*.mjs", "tests/**/*.mjs", "eslint.config.js"],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: "module",
            globals: { ...globals.node },
        },
    },
    {
        // Callbacks passed to page.evaluate() run in the browser.
        files: ["tests/**/*.mjs"],
        languageOptions: {
            globals: { ...globals.browser, chrome: "readonly" },
        },
    },
];
