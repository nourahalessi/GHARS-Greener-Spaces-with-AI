// أدوات مشتركة لاختبارات الواجهة: قائمة الصفحات المختبرة، وجمع أخطاء المتصفح، وصورة اختبار صغيرة.
import type { Page } from "@playwright/test";

/** معرّف مشروع «سطح» التجريبي في وضع العرض (lib/demo.ts) */
export const DEMO_PROJECT = "11111111-1111-4111-8111-111111111111";

export const PAGES = [
  { name: "الرئيسية", path: "/" },
  { name: "الدخول", path: "/auth" },
  { name: "تحليل مساحة", path: "/analyze" },
  { name: "مشاريعي", path: "/projects" },
  { name: "خطة الغرس", path: `/projects/${DEMO_PROJECT}/plan` },
  { name: "المتابعة", path: `/projects/${DEMO_PROJECT}/growth` },
  { name: "مصادر الصور", path: "/credits" },
  { name: "عن غرس", path: "/about" },
] as const;

/** يجمع أخطاء JavaScript وأخطاء الطرفية في الصفحة */
export function collectErrors(page: Page, { allowMissingResources = false } = {}) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    if (allowMissingResources && msg.text().startsWith("Failed to load resource")) return;
    errors.push(`console: ${msg.text()}`);
  });
  return errors;
}

/** صورة PNG بحجم 1×1 بكسل لاختبار الرفع */
export const TEST_PNG = {
  name: "roof.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
};
