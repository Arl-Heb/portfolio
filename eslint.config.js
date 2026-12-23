// lint rules for the site's scripts and the tests. catches typos, undefined
// names, unused code and accidental globals before they reach the live site
const globals = require("globals");

module.exports = [
  { ignores: ["node_modules/**", "test-results/**", "playwright-report/**", "tests/.visual/**", "vendor/**"] },
  {
    // the site's scripts are plain scripts that load in order (no build
    // step). charts.js and projects.js share their helpers with the files
    // after them, so those names are listed here and every other name has to
    // be declared. app.js, ink.js and send-flight.js keep everything inside a
    // function, so they add nothing to the page
    files: ["js/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: {
        ...globals.browser,
        THREE: "readonly",
        // from charts.js
        journeyChart: "readonly", iaChart: "readonly", iaFeature: "readonly", iaShortcut: "readonly", flowChart: "readonly",
        severityChart: "readonly", barChart: "readonly", hoursChart: "readonly", shareChart: "readonly", stackChart: "readonly", dotChart: "readonly", scoreGrid: "readonly", intervalChart: "readonly", pairChart: "readonly", scatterChart: "readonly", applyChartStyles: "readonly",
        // from projects.js
        esc: "readonly", raw: "readonly", Html: "readonly", imgSet: "readonly", dims: "readonly", fig: "readonly", pair: "readonly", stats: "readonly",
        decision: "readonly", testTable: "readonly", ruleTable: "readonly", more: "readonly", loadTestLog: "readonly", susGauge: "readonly", clip: "readonly",
        NOW: "readonly", BIG_IMAGES: "readonly", TEST_LOG_URL: "readonly"
      }
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
      "no-redeclare": "error",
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
  { files: ["**/*.mjs"], languageOptions: { sourceType: "module" } },
  // the two files that share helpers define the names listed above, so
  // they're allowed to redeclare them
  { files: ["js/charts.js", "js/projects.js"], rules: { "no-redeclare": "off", "no-unused-vars": ["error", { args: "none", caughtErrors: "none", varsIgnorePattern: "^(journeyChart|iaChart|iaFeature|iaShortcut|flowChart|severityChart|barChart|hoursChart|shareChart|stackChart|dotChart|scoreGrid|intervalChart|pairChart|scatterChart|applyChartStyles|esc|raw|Html|imgSet|dims|fig|pair|stats|decision|testTable|ruleTable|more|loadTestLog|susGauge|clip|NOW|BIG_IMAGES|TEST_LOG_URL)$" }] } }
];
