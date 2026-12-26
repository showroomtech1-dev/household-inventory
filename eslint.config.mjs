import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const HTTP = { name: "axios", message: "Go through endpoints/ and a hook (Frontend Guide §6)." };
const TRANSPORT = { group: ["**/transport/http"], message: "Go through endpoints/ and a hook (Frontend Guide §6)." };

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "**/.vercel/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { rules: { "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", ignoreRestSiblings: true }], "no-alert": "error" } },
  {
    files: ["client/src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: { globals: globals.browser },
    rules: {
      "no-restricted-globals": ["error", "confirm", "prompt"],
      "no-console": ["error", { allow: ["info", "warn", "error"] }],
      // Only inside dialogs and the price field that a tap has just opened.
      "jsx-a11y/no-autofocus": "off",
    },
  },
  { files: ["client/src/{components,pages}/**"], rules: { "no-restricted-imports": ["error", { paths: [HTTP], patterns: [TRANSPORT, { group: ["**/endpoints/*"], message: "Use a hook from hooks/." }] }] } },
  { files: ["client/public/*.js"], languageOptions: { sourceType: "script", globals: { ...globals.browser, ...globals.serviceworker } } },
  { files: ["server/**/*.ts"], languageOptions: { globals: globals.node } },
  {
    files: ["server/src/**/*.ts"],
    ignores: ["server/src/config/env.ts", "server/src/infrastructure/database/migrate.ts"],
    rules: { "no-restricted-syntax": ["error", { selector: "MemberExpression[object.name='process'][property.name='env']", message: "Read settings from config/env.ts." }], "no-console": "error" },
  },
  {
    files: ["server/src/modules/**/{controllers,routes}/*.ts"],
    rules: { "no-restricted-imports": ["error", { paths: [{ name: "typeorm", message: "Controllers call services." }], patterns: [{ group: ["**/entities/*", "**/repositories/*"], message: "Controllers call services." }] }] },
  },
);
