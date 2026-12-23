// اختبارات ترجمة أخطاء Supabase Auth إلى رسائل عربية (lib/auth-errors.ts).
import { AUTH_MSG, translateAuthError } from "@/lib/auth-errors";
import { MSG } from "@/lib/validation";

describe("translateAuthError", () => {
  it("بيانات دخول خاطئة ← رسالة عامة فوق زر الدخول", () => {
    expect(translateAuthError({ code: "invalid_credentials", message: "Invalid login credentials" })).toEqual(
      {
        form: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
      },
    );
    expect(translateAuthError({ message: "Invalid login credentials" })).toEqual({
      form: AUTH_MSG.invalidCredentials,
    });
  });

  it.each([
    { code: "user_already_exists", message: "User already registered" },
    { code: "email_exists", message: "Email address already exists" },
    { message: "A user with this email address has already been registered" },
  ])("بريد مسجّل مسبقًا (%p)", (err) => {
    expect(translateAuthError(err)).toEqual({ form: "هذا البريد مسجّل مسبقًا، جرّب تسجيل الدخول" });
  });

  it.each([
    { code: "weak_password", message: "Password should contain at least one character of each: abc, 123" },
    { message: "Password should be at least 8 characters." },
  ])("كلمة مرور ضعيفة ← رسالة الشروط تحت خانة كلمة المرور (%p)", (err) => {
    expect(translateAuthError(err)).toEqual({ field: "password", message: MSG.newPassword });
  });

  it("بريد غير صالح ← تحت خانة البريد", () => {
    expect(
      translateAuthError({
        code: "email_address_invalid",
        message: 'Email address "a@b" is invalid',
      }),
    ).toEqual({ field: "email", message: MSG.email });
  });

  it("رسائل أخرى معروفة", () => {
    expect(translateAuthError({ code: "email_not_confirmed", message: "Email not confirmed" })).toEqual({
      form: AUTH_MSG.emailNotConfirmed,
    });
    expect(translateAuthError({ code: "over_email_send_rate_limit", message: "x" })).toEqual({
      form: AUTH_MSG.rateLimit,
    });
    expect(translateAuthError({ code: "signup_disabled", message: "Signups not allowed" })).toEqual({
      form: AUTH_MSG.signupDisabled,
    });
    expect(translateAuthError({ message: "Failed to fetch" })).toEqual({ form: AUTH_MSG.network });
  });

  it("أي خطأ غير معروف ← رسالة عامة", () => {
    expect(translateAuthError({ message: "Something else" })).toEqual({ form: AUTH_MSG.unknown });
    expect(translateAuthError(null)).toEqual({ form: AUTH_MSG.unknown });
  });
});
