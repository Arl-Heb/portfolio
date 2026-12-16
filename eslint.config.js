// lint rules for the site's scripts and the tests. catches typos, undefined
// names, unused code and accidental globals before they reach the live site
const globals = require("globals");

module.exports = [
  { ignores: ["node_modules/**", "test-results/**", "playwright-report/**", "tests/.visual/**", "vendor/**"] },
  {
    files: ["js/**/*.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: { ...globals.browser, THREE: "readonly" } },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
      "no-redeclare": "error",
      "no-implicit-globals": "error",
      "no-dupe-keys": "error",
      "no-unreachable": "error",
      "eqeqeq": ["error", "smart"],
      "no-var": "error",
      "prefer-const": "error"
    }
  },
  {
    files: ["tests/**/*.js", "tests/**/*.mjs", "*.config.js", "scripts/**/*.mjs"],
    languageOptions: { ecmaVersion: 2022, sourceType: "commonjs", globals: { ...globals.node, ...globals.browser } },
    rules: { "no-undef": "error", "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }] }
  },
  { files: ["**/*.mjs"], languageOptions: { sourceType: "module" } }
];
