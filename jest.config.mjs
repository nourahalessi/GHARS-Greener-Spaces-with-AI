/**
 * إعداد Jest لاختبارات الوحدة.
 * دوره في المنصة: البنية العامة للاختبار؛ يختبر دوال lib للوظائف الثلاث دون اتصال بـ Gemini أو Supabase.
 * الفكرة: يعتمد next/jest لتحويل TypeScript بـ SWC وقراءة الاختصار @/، ويبحث عن الاختبارات في tests/.
 * مرتبطة بـ: tests/، و tsconfig.json.
 */
import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

const config = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/**/*.test.ts"],
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" },
  clearMocks: true,
};

export default createJestConfig(config);
