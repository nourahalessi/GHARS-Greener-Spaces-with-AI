/**
 * خادم اختبارات e2e: يبني المنصة ويشغّلها في وضع العرض داخل .next-e2e على المنفذ 3100.
 * دوره في المنصة: البنية العامة للاختبار؛ يشغّله Playwright قبل الاختبارات.
 * الفكرة: متغيرات Supabase و Gemini الفارغة تتقدّم على قيم .env.local، فلا تصل الاختبارات إلى البيانات الحقيقية؛
 * ويُعاد next-env.d.ts إلى حاله بعد البناء.
 * مرتبطة بـ: playwright.config.ts، و next.config.ts (NEXT_DIST_DIR).
 */
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const PORT = process.env.E2E_PORT || "3100";
const NEXT_BIN = "node_modules/next/dist/bin/next";

const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
  GEMINI_API_KEY: "",
  NEXT_PUBLIC_SITE_URL: "",
  NEXT_DIST_DIR: ".next-e2e",
  NEXT_TELEMETRY_DISABLED: "1",
};

// البناء يعيد كتابة next-env.d.ts ليشير إلى .next-e2e؛ يُستعاد بعده كما كان.
const nextEnvFile = "next-env.d.ts";
let nextEnvBefore = null;
try {
  nextEnvBefore = readFileSync(nextEnvFile, "utf8");
} catch {
  // الملف غير موجود بعد
}

const build = spawnSync(process.execPath, [NEXT_BIN, "build"], { env, stdio: "inherit" });
if (nextEnvBefore !== null) writeFileSync(nextEnvFile, nextEnvBefore);
if (build.status !== 0) process.exit(build.status ?? 1);

const server = spawn(process.execPath, [NEXT_BIN, "start", "-p", PORT], { env, stdio: "inherit" });
const stop = () => server.kill();
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
process.on("exit", stop);
server.on("exit", (code) => process.exit(code ?? 0));
