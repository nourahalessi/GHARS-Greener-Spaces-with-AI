// اختبارات المحلّل البيئي في المتصفح: رسائل الخطأ العربية، والمسار الكامل حتى خطة الغرس في وضع العرض.
import { expect, test } from "@playwright/test";
import { collectErrors, TEST_PNG } from "./helpers";

test("إرسال النموذج فارغًا يُظهر رسائل الخطأ العربية", async ({ page }) => {
  await page.goto("/analyze");
  await page.getByRole("button", { name: "حلّل مساحتي" }).click();

  await expect(page.getByText("راجع الحقول المحددة أدناه")).toBeVisible();
  await expect(page.getByText("أرفق صورة للمكان")).toBeVisible();
  await expect(page.locator("#spaceType-error")).toContainText("اختر نوع المساحة");
  await expect(page.locator("#area-error")).toContainText("هذا الحقل مطلوب");
  await expect(page.locator("#sunHours-error")).toContainText("هذا الحقل مطلوب");
  await expect(page.locator("#watering-error")).toContainText("اختر مدى توفر السقي");

  // الحقول المخطئة مربوطة برسائلها لقارئ الشاشة
  await expect(page.locator("#area")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#area")).toHaveAttribute("aria-describedby", /area-error/);
});

test("قيم خارج المدى تُظهر رسائلها", async ({ page }) => {
  await page.goto("/analyze");
  await page.locator("#area").fill("0");
  await page.locator("#sunHours").fill("30");
  await page.getByRole("button", { name: "حلّل مساحتي" }).click();
  await expect(page.locator("#area-error")).toContainText("يجب أن تكون المساحة أكبر من صفر");
  await expect(page.locator("#sunHours-error")).toContainText("يجب أن تكون ساعات الشمس بين 0 و24 ساعة");
});

test("التحليل الكامل في وضع العرض حتى خطة الغرس", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = collectErrors(page);
  await page.goto("/analyze");

  await page.locator("#photo").setInputFiles(TEST_PNG);
  await page.locator('label:has(input[name="spaceType"][value="roof"])').click();
  await page.locator("#area").fill("25");
  await page.locator("#sunHours").fill("6");
  await page.locator('label:has(input[name="watering"][value="weekly"])').click();
  await page.getByRole("button", { name: "حلّل مساحتي" }).click();

  await expect(page.getByText("اكتمل التحليل بنجاح")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "نتيجة تقييم المساحة" })).toBeVisible();

  await page.getByRole("link", { name: "اعرض النباتات المقترحة" }).click();
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]{36}\/plan$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("خطة الغرس");
  await expect(page.getByRole("heading", { name: /النباتات المقترحة \(\d+\)/ })).toBeVisible({
    timeout: 20_000,
  });

  // كل المقترحات مختارة مبدئيًا: إلغاء واحد منها ثم حفظ الخطة
  const boxes = page.getByRole("checkbox");
  const total = await boxes.count();
  expect(total).toBeGreaterThanOrEqual(3);
  await expect(boxes.first()).toBeChecked();
  await boxes.first().uncheck();
  await expect(page.getByText("أضف إلى الخطة")).toHaveCount(1);
  await page.getByRole("button", { name: `احفظ في خطة الغرس (${total - 1})` }).click();
  await expect(page.getByRole("link", { name: "ابدأ متابعة النمو" })).toBeVisible({ timeout: 20_000 });

  expect(errors).toEqual([]);
});
