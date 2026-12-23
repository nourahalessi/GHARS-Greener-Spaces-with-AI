// اختبارات نموذجي الدخول والتسجيل: توقيت رسائل الخطأ ولونها، وشروط الحساب الجديد، وتفريغ الخانات عند التبديل.
import { expect, test, type Page } from "@playwright/test";

const RED = "rgb(180, 35, 24)"; // #B42318

const MSG = {
  emailRequired: "أدخل بريدك الإلكتروني",
  emailFormat: "أدخل بريدًا إلكترونيًا صحيحًا، مثل name@example.com",
  passwordRequired: "أدخل كلمة المرور",
  passwordShort: "كلمة المرور يجب أن تكون 8 أحرف أو أكثر",
  needsLetter: "أضف حرفًا واحدًا على الأقل إلى كلمة المرور",
  needsDigit: "أضف رقمًا واحدًا على الأقل إلى كلمة المرور",
  hint: "8 أحرف أو أكثر، وتحتوي حروفًا وأرقامًا",
  confirmRequired: "أعد كتابة كلمة المرور",
  mismatch: "كلمتا المرور غير متطابقتين",
};

const signup = (page: Page) => ({
  email: page.locator("#signup-email"),
  password: page.locator("#signup-password"),
  confirm: page.locator("#signup-confirm"),
  passwordError: page.locator("#signup-password-error"),
  confirmError: page.locator("#signup-confirm-error"),
  emailError: page.locator("#signup-email-error"),
  submit: page.getByRole("button", { name: "إنشاء الحساب" }),
});

test.describe("حساب جديد", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth?mode=signup");
  });

  test("لا أخطاء قبل أن يبدأ المستخدم، والسطر الإرشادي ظاهر", async ({ page }) => {
    const f = signup(page);
    await f.email.focus();
    await f.password.focus(); // مغادرة خانة البريد دون كتابة
    await expect(page.locator(".field-error")).toHaveCount(0);
    await expect(page.locator("#signup-password-hint")).toHaveText(MSG.hint);
    await expect(f.password).toHaveAttribute("aria-describedby", "signup-password-hint");
  });

  for (const [label, value, msg] of [
    ["أرقام فقط", "12345678", MSG.needsLetter],
    ["حروف فقط", "abcdefgh", MSG.needsDigit],
    ["أقل من 8", "abc12", MSG.passwordShort],
  ]) {
    test(`كلمة مرور ${label} ← «${msg}» بعد مغادرة الخانة`, async ({ page }) => {
      const f = signup(page);
      await f.password.fill(value);
      await expect(f.passwordError).toBeEmpty(); // لا رسالة أثناء الكتابة الأولى
      await f.password.blur();
      await expect(f.passwordError).toHaveText(`خطأ: ${msg}`);
      await expect(f.password).toHaveAttribute("aria-invalid", "true");
      await expect(f.password).toHaveAttribute("aria-describedby", "signup-password-error");
      await expect(page.locator("#signup-password-hint")).toHaveCount(0);
      // اللون الأحمر للرسالة وإطار الخانة
      await expect(f.passwordError.locator("p")).toHaveCSS("color", RED);
      await expect(f.password).toHaveCSS("border-top-color", RED);
    });
  }

  test("الرسالة تتحدّث أثناء الكتابة حتى تختفي عند التصحيح", async ({ page }) => {
    const f = signup(page);
    await f.password.fill("1234");
    await f.password.blur();
    await expect(f.passwordError).toContainText(MSG.passwordShort);
    await f.password.fill("12345678");
    await expect(f.passwordError).toContainText(MSG.needsLetter);
    await f.password.fill("1234567a");
    await expect(f.passwordError).toBeEmpty();
    await expect(f.password).toHaveAttribute("aria-invalid", "false");
    await expect(page.locator("#signup-password-hint")).toBeVisible();
  });

  test("عدم التطابق، ويتحدّث التأكيد عند تغيير كلمة المرور الأصلية", async ({ page }) => {
    const f = signup(page);
    await f.password.fill("Ghars2026");
    await f.confirm.fill("Ghars2027");
    await f.confirm.blur();
    await expect(f.confirmError).toContainText(MSG.mismatch);
    await f.confirm.fill("Ghars2026");
    await expect(f.confirmError).toBeEmpty();
    await f.password.fill("Ghars2025");
    await expect(f.confirmError).toContainText(MSG.mismatch);
  });

  test("البريد: صيغة خاطئة ثم فارغ", async ({ page }) => {
    const f = signup(page);
    await f.email.fill("user@");
    await f.email.blur();
    await expect(f.emailError).toContainText(MSG.emailFormat);
    await f.email.fill("");
    await expect(f.emailError).toContainText(MSG.emailRequired);
  });

  test("الإرسال فارغًا يُظهر كل الرسائل وينقل المؤشر إلى أول خانة خاطئة", async ({ page }) => {
    const f = signup(page);
    await f.submit.click();
    await expect(f.emailError).toContainText(MSG.emailRequired);
    await expect(f.passwordError).toContainText(MSG.passwordRequired);
    await expect(f.confirmError).toContainText(MSG.confirmRequired);
    await expect(f.email).toBeFocused();
    await expect(page.getByText("تم إنشاء حسابك بنجاح")).toHaveCount(0);
  });

  test("المؤشر ينتقل إلى أول خانة خاطئة فقط", async ({ page }) => {
    const f = signup(page);
    await f.email.fill("user@example.com");
    await f.password.fill("abcdefgh");
    await f.confirm.fill("abcdefgh");
    await f.submit.click();
    await expect(f.passwordError).toContainText(MSG.needsDigit);
    await expect(f.password).toBeFocused();
  });

  test("كل الخانات صحيحة ← يُرسل الطلب", async ({ page }) => {
    const f = signup(page);
    await f.email.fill("user@example.com");
    await f.password.fill("Ghars2026");
    await f.confirm.fill("Ghars2026");
    await f.submit.click();
    await expect(page.getByText("تم إنشاء حسابك بنجاح")).toBeVisible();
    await expect(page.locator(".field-error")).toHaveCount(0);
  });

  test("خصائص الإكمال التلقائي ومعرّف النموذج", async ({ page }) => {
    const f = signup(page);
    await expect(page.locator("form#signup-form")).toHaveCount(1);
    await expect(page.locator("form#signin-form")).toHaveCount(0);
    await expect(f.email).toHaveAttribute("autocomplete", "off");
    await expect(f.password).toHaveAttribute("autocomplete", "new-password");
    await expect(f.confirm).toHaveAttribute("autocomplete", "new-password");
  });
});

test.describe("تسجيل الدخول", () => {
  const submit = (page: Page) => page.getByRole("button", { name: "دخول", exact: true });

  test("الإرسال فارغًا: البريد وكلمة المرور مطلوبان فقط", async ({ page }) => {
    await page.goto("/auth");
    await submit(page).click();
    await expect(page.locator("#signin-email-error")).toContainText(MSG.emailRequired);
    await expect(page.locator("#signin-password-error")).toContainText(MSG.passwordRequired);
    await expect(page.locator("#signin-email")).toBeFocused();
    await expect(page.locator("#signin-confirm")).toHaveCount(0);
  });

  test("صيغة بريد خاطئة", async ({ page }) => {
    await page.goto("/auth");
    await page.locator("#signin-email").fill("user@");
    await page.locator("#signin-email").blur();
    await expect(page.locator("#signin-email-error")).toContainText(MSG.emailFormat);
  });

  test("لا شرط طول أو حروف وأرقام (الحسابات القديمة)", async ({ page }) => {
    await page.goto("/auth");
    await page.locator("#signin-email").fill("user@example.com");
    await page.locator("#signin-password").fill("123");
    await submit(page).click();
    await expect(page.getByText("تم تسجيل الدخول")).toBeVisible();
    await expect(page.locator(".field-error")).toHaveCount(0);
  });

  test("خصائص الإكمال التلقائي ومعرّف النموذج", async ({ page }) => {
    await page.goto("/auth");
    await expect(page.locator("form#signin-form")).toHaveCount(1);
    await expect(page.locator("#signin-email")).toHaveAttribute("autocomplete", "email");
    await expect(page.locator("#signin-password")).toHaveAttribute("autocomplete", "current-password");
  });
});

test("التبديل بين التبويبين يفرّغ كل الخانات ويمسح الرسائل", async ({ page }) => {
  await page.goto("/auth");
  // إرسال ناقص (دون كلمة مرور) حتى تبقى الصفحة وتظهر رسالة خطأ
  await page.locator("#signin-email").fill("old@");
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await expect(page.locator(".field-error")).not.toHaveCount(0);

  await page.getByRole("button", { name: "حساب جديد" }).click();
  const f = signup(page);
  await expect(f.email).toHaveValue("");
  await expect(f.password).toHaveValue("");
  await expect(f.confirm).toHaveValue("");
  await expect(page.locator(".field-error")).toHaveCount(0);

  await f.email.fill("new@");
  await f.password.fill("123");
  await f.submit.click();
  await expect(page.locator(".field-error")).not.toHaveCount(0);

  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page.locator("#signin-email")).toHaveValue("");
  await expect(page.locator("#signin-password")).toHaveValue("");
  await expect(page.locator(".field-error")).toHaveCount(0);

  await page.getByRole("button", { name: "حساب جديد" }).click();
  await expect(f.email).toHaveValue("");
  await expect(f.password).toHaveValue("");
  await expect(f.confirm).toHaveValue("");
  await expect(page.locator(".field-error")).toHaveCount(0);
  await expect(page.locator("#signup-password-hint")).toBeVisible();
});
