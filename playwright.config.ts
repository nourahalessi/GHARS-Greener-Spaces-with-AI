/**
 * إعداد Playwright لاختبارات الواجهة من البداية إلى النهاية.
 * دوره في المنصة: البنية العامة للاختبار؛ يختبر الصفحات والأدوات الثلاث في المتصفح.
 * الفكرة: يشغّل نسخة وضع العرض على المنفذ 3100 فلا تلمس الاختبارات البيانات الحقيقية، بثلاثة عمّال متوازين.
 * مرتبطة بـ: scripts/e2e-server.mjs، و e2e/.
 */
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT || 3100);

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  // ثلاثة عمّال: تحسين الصور عند أول طلب (sharp) يستهلك المعالج، وأكثر من ذلك يبطئ الصفحات حتى تنتهي المهلة.
  workers: 3,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "ar-SA",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "node scripts/e2e-server.mjs",
    url: `http://localhost:${PORT}`,
    // لا يُعاد استخدام خادم قائم: كل تشغيل يبني نسخة وضع العرض من جديد.
    reuseExistingServer: false,
    timeout: 300_000,
    env: { E2E_PORT: String(PORT) },
  },
});
