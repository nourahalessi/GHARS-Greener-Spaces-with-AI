/**
 * إعداد ESLint للمنصة.
 * دوره في المنصة: البنية العامة لجودة الكود.
 * الفكرة: قواعد Next.js و TypeScript، مع تعطيل قواعد التنسيق المتعارضة مع Prettier وتجاهل مجلدات البناء.
 * مرتبطة بـ: package.json (السكربت lint)، و .prettierrc.
 */
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const eslintConfig = [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      ".next-e2e/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "next-env.d.ts",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript", "prettier"),
];

export default eslintConfig;
