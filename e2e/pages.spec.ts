// اختبارات فتح الصفحات دون أخطاء، وصفحات 404، وعدم وجود تمرير أفقي على عرض الجوال 375px.
import { expect, test } from "@playwright/test";
import { collectErrors, PAGES } from "./helpers";

test.describe("فتح الصفحات", () => {
  for (const { name, path } of PAGES) {
    test(`${name} (${path}) تفتح دون أخطاء`, async ({ page }) => {
      const errors = collectErrors(page);
      const res = await page.goto(path);
      expect(res?.status(), "رمز الاستجابة").toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", "ar");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await page.waitForLoadState("networkidle");
      expect(errors).toEqual([]);
    });
  }

  test("صفحة 404 تظهر لمسار غير موجود", async ({ page }) => {
    const errors = collectErrors(page, { allowMissingResources: true });
    const res = await page.goto("/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "الصفحة غير موجودة" })).toBeVisible();
    await expect(page.getByText("الرابط الذي تبحث عنه غير موجود أو تم تغييره.")).toBeVisible();
    await page.getByRole("link", { name: "العودة للرئيسية" }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/");
    expect(errors).toEqual([]);
  });

  for (const sub of ["plan", "growth"]) {
    test(`مشروع غير موجود (/projects/…/${sub}) يعرض 404 الخاصة بالمشاريع`, async ({ page }) => {
      const errors = collectErrors(page, { allowMissingResources: true });
      const res = await page.goto(`/projects/00000000-0000-4000-8000-000000000000/${sub}`);
      expect(res?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1, name: "الصفحة غير موجودة" })).toBeVisible();
      await expect(page.getByText("ربما حُذف المشروع أو أن الرابط غير صحيح.")).toBeVisible();
      await page.getByRole("link", { name: "العودة إلى مشاريعي" }).click();
      await expect(page).toHaveURL(/\/projects$/);
      expect(errors).toEqual([]);
    });
  }

  test("وضع العرض مفعّل: «مشاريعي» تعرض المشاريع التجريبية دون تحويل إلى الدخول", async ({ page }) => {
    await page.goto("/projects");
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.locator(`a[href*="11111111-1111-4111-8111-111111111111"]`).first()).toBeVisible();
  });
});

test.describe("عرض الجوال 375px", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  for (const { name, path } of [...PAGES, { name: "404", path: "/no-such-page" }]) {
    test(`لا تمرير أفقي في ${name}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      // التمرير حتى النهاية يُظهر عناصر حركة الظهور قبل القياس
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(1200);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }
});
