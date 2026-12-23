/**
 * ترجمة أخطاء Supabase Auth إلى رسائل عربية واضحة.
 * دورها في المنصة: البنية العامة لنموذجي الدخول والتسجيل.
 * الفكرة: تُطابق رمز الخطأ أو نصه، وتحدّد هل الرسالة لخانة بعينها (البريد أو كلمة المرور)
 * أم عامة فوق زر الإرسال، مثل «البريد الإلكتروني أو كلمة المرور غير صحيحة».
 * مرتبطة بـ: app/auth/AuthForm.tsx، و lib/validation.ts (رسالة شروط كلمة المرور).
 */
import { MSG } from "./validation";

export const AUTH_MSG = {
  invalidCredentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  emailNotConfirmed: "لم يتم تأكيد البريد بعد. افتح رسالة التأكيد في بريدك ثم سجّل الدخول.",
  alreadyRegistered: "هذا البريد مسجّل مسبقًا، جرّب تسجيل الدخول",
  rateLimit: "محاولات كثيرة، انتظر قليلًا ثم أعد المحاولة",
  signupDisabled: "إنشاء الحسابات متوقف حاليًا، حاول لاحقًا",
  network: "تعذّر الاتصال بالخادم، تحقّق من اتصالك ثم أعد المحاولة",
  unknown: "حدث خطأ غير متوقع، أعد المحاولة بعد قليل",
} as const;

/** نتيجة الترجمة: رسالة تحت خانة محددة، أو رسالة عامة فوق زر الإرسال */
export type AuthErrorResult = { field: "email" | "password"; message: string } | { form: string };

export function translateAuthError(
  err: { message?: string; code?: string } | null | undefined,
): AuthErrorResult {
  const code = (err?.code ?? "").toLowerCase();
  const m = (err?.message ?? "").toLowerCase();

  if (code === "invalid_credentials" || m.includes("invalid login credentials"))
    return { form: AUTH_MSG.invalidCredentials };
  if (code === "email_not_confirmed" || m.includes("email not confirmed"))
    return { form: AUTH_MSG.emailNotConfirmed };
  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    m.includes("already registered") ||
    m.includes("already been registered") ||
    m.includes("already exists")
  )
    return { form: AUTH_MSG.alreadyRegistered };
  if (code === "weak_password" || m.includes("password should") || m.includes("weak password"))
    return { field: "password", message: MSG.newPassword };
  if (code === "email_address_invalid" || (m.includes("email") && m.includes("invalid")))
    return { field: "email", message: MSG.email };
  if (code.startsWith("over_") || m.includes("rate limit")) return { form: AUTH_MSG.rateLimit };
  if (code === "signup_disabled" || m.includes("signups not allowed"))
    return { form: AUTH_MSG.signupDisabled };
  if (m.includes("failed to fetch") || m.includes("network")) return { form: AUTH_MSG.network };
  return { form: AUTH_MSG.unknown };
}
