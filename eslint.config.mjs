import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const rawHex = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})(?![\w-])/i;
const stockColor = /\b(?:bg|text|border|divide|ring|outline|stroke|fill)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950))\b/;
const arbitraryColor = /\b(?:bg|text|border|divide|ring|outline|stroke|fill)-\[(?:rgba?|hsla?|oklch|oklab|color)\(/i;

const designSystem = {
  rules: {
    "use-color-tokens": {
      meta: {
        type: "problem",
        schema: [],
        messages: { raw: "Use a semantic color token from src/app/design-tokens.css." },
      },
      create(context) {
        function check(node, value) {
          if (typeof value === "string" && (
            rawHex.test(value) || stockColor.test(value) || arbitraryColor.test(value)
          )) {
            context.report({ node, messageId: "raw" });
          }
        }
        return {
          Literal(node) { check(node, node.value); },
          TemplateElement(node) { check(node, node.value.raw); },
        };
      },
    },
  },
};

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      ".next-dev/**",
      ".next-dev-*/**",
      "node_modules/**",
      "data/**",
      "design-system-preview.html",
      "next-env.d.ts",
      ".claude/**",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    files: ["src/app/**/*.tsx", "src/components/**/*.{ts,tsx}", "src/lib/shields.ts"],
    // Illustration palettes and non-CSS browser/OG metadata are authored as assets.
    ignores: ["src/components/illustrations.tsx", "src/app/layout.tsx", "src/app/opengraph-image.tsx"],
    plugins: { "design-system": designSystem },
    rules: { "design-system/use-color-tokens": "error" },
  },
];

export default eslintConfig;
