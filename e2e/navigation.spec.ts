// اختبارات التنقل: روابط الترويسة والتذييل وقائمة الجوال ورابط التخطي، وصفحة «عن غرس».
import { expect, test, type Locator, type Page } from "@playwright/test";

async function internalLinks(area: Locator) {
  const hrefs = await area
    .locator('a[href^="/"]')
    .evaluateAll((as) =>
      as.map((a) => ({ href: a.getAttribute("href")!, text: (a.textContent ?? "").trim() })),
    );
  return hrefs;
}

async function checkLinks(page: Page, areaSelector: string, expected: string[]) {
  await page.goto("/");
  const links = await internalLinks(page.locator(areaSelector));
  expect(links.map((l) => l.href).sort()).toEqual(expect.arrayContaining(expected));

  for (const { href } of links) {
    await page.goto("/");
    await page.locator(areaSelector).locator(`a[href="${href}"]`).first().click();
    await expect(page).toHaveURL((url) => url.pathname === href);
    await expect(page.locator("h1")).toBeVisible();
  }
}

test("روابط الترويسة تعمل", async ({ page }) => {
  await checkLinks(page, "header", ["/", "/about", "/analyze", "/auth", "/projects"]);
});

test("روابط التذييل تعمل", async ({ page }) => {
  await checkLinks(page, "footer", ["/", "/about", "/analyze", "/credits", "/projects"]);
});

test.describe("قائمة الجوال", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("زر القائمة يفتح الروابط وينتقل إلى «مشاريعي»", async ({ page }) => {
    await page.goto("/");
    const toggle = page.locator("header button[aria-expanded]");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.locator("header").getByRole("link", { name: "مشاريعي" }).last().click();
    await expect(page).toHaveURL(/\/projects$/);
  });
});

test("«عن غرس» تفتح من الترويسة والتذييل بعنوانها ومحتواها", async ({ page }) => {
  for (const area of ["header", "footer"]) {
    await page.goto("/");
    await page.locator(area).getByRole("link", { name: "عن غرس" }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page).toHaveTitle("عن غرس | غرس");
    await expect(page.getByRole("heading", { level: 1, name: "عن غرس" })).toBeVisible();
  }
  for (const h of [
    "الفكرة",
    "لماذا غرس؟",
    "ماذا يقدّم غرس؟",
    "مصدر البيانات",
    "التقنيات المستخدمة",
    "عن المشروع",
  ]) {
    await expect(page.getByRole("heading", { level: 2, name: h })).toBeVisible();
  }
  await expect(page.getByText("فكرة وتصميم وتطوير: نُوره العيسي").first()).toBeVisible();
  await expect(page.getByText("مشروع ضمن معسكر اترا — 2026")).toBeVisible();
  // عدد النباتات لم يعد معروضًا في «مصدر البيانات»
  await expect(page.getByText(/نباتًا في قاعدة بيانات/)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "حلّل مساحتك" })).toHaveAttribute("href", "/analyze");
  await expect(page.getByRole("main").getByRole("link", { name: "مشاريعي" })).toHaveAttribute(
    "href",
    "/projects",
  );
});

test("الترويسة شفافة فوق صورة «عن غرس»", async ({ page }) => {
  await page.goto("/about");
  await expect(page.locator("header")).toHaveAttribute("data-transparent", "true");
});

test("الترويسة شفافة فوق صورة صفحة الدخول، دون زر «الدخول»", async ({ page }) => {
  await page.goto("/auth");
  await expect(page.locator("header")).toHaveAttribute("data-transparent", "true");
  await expect(page.locator("header").getByRole("link", { name: "الدخول" })).toHaveCount(0);
});

test("رابط التخطي ينقل التركيز إلى المحتوى", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.locator("a.skip-link");
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});
