/**
 * التحقق المشترك من المدخلات برسائل عربية، يعمل في المتصفح وعلى الخادم.
 * دوره في المنصة: نموذج المحلّل البيئي ونقاط API، ونموذجا الدخول والتسجيل.
 * الفكرة: دوال صغيرة تعيد رسالة الخطأ أو null، ومنها شروط كلمة مرور الحساب الجديد
 * (8 أحرف أو أكثر، وحرف لاتيني، ورقم) والتحقق من أن مسار الصورة يخص المستخدم.
 * مرتبطة بـ: app/auth/AuthForm.tsx، و app/analyze/AnalyzeForm.tsx، و lib/http.ts.
 */
import { ALLOWED_PHOTO_TYPES, MAX_AREA, MAX_PHOTO_BYTES, SPACE_TYPES, WATERING } from "./constants";

export type FieldErrors = Record<string, string>;

export const MSG = {
  required: "هذا الحقل مطلوب",
  city: "تعذّر تحديد مدينة الرياض، حدّث الصفحة وأعد المحاولة",
  spaceType: "اختر نوع المساحة",
  watering: "اختر مدى توفر السقي",
  areaNumber: "أدخل المساحة رقمًا بالمتر المربع",
  areaPositive: "يجب أن تكون المساحة أكبر من صفر",
  areaMax: "يجب ألا تتجاوز المساحة 10,000 م²",
  sunNumber: "أدخل عدد ساعات الشمس رقمًا",
  sunRange: "يجب أن تكون ساعات الشمس بين 0 و24 ساعة",
  photoRequired: "أرفق صورة للمكان",
  photoType: "صيغة الصورة غير مدعومة، استخدم JPG أو PNG أو WEBP",
  photoSize: "حجم الصورة أكبر من 5 ميغابايت، اختر صورة أصغر",
  emailRequired: "أدخل بريدك الإلكتروني",
  email: "أدخل بريدًا إلكترونيًا صحيحًا، مثل name@example.com",
  passwordRequired: "أدخل كلمة المرور",
  passwordShort: "كلمة المرور يجب أن تكون 8 أحرف أو أكثر",
  passwordNeedsLetter: "أضف حرفًا واحدًا على الأقل إلى كلمة المرور",
  passwordNeedsDigit: "أضف رقمًا واحدًا على الأقل إلى كلمة المرور",
  passwordHint: "8 أحرف أو أكثر، وتحتوي حروفًا وأرقامًا",
  newPassword: "كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي حروفًا وأرقامًا",
  confirmRequired: "أعد كتابة كلمة المرور",
  passwordMatch: "كلمتا المرور غير متطابقتين",
  compareNeedsTwo: "يلزم وجود صورتين على الأقل لإجراء المقارنة. ارفع صورة متابعة جديدة أولًا.",
  plansEmpty: "اختر نباتًا واحدًا على الأقل لحفظه في خطة الغرس",
} as const;

const isBlank = (v: unknown) => v === undefined || v === null || String(v).trim() === "";

export function validateArea(raw: unknown): string | null {
  if (isBlank(raw)) return MSG.required;
  const n = Number(raw);
  if (!Number.isFinite(n)) return MSG.areaNumber;
  if (n <= 0) return MSG.areaPositive;
  if (n > MAX_AREA) return MSG.areaMax;
  return null;
}

export function validateSunHours(raw: unknown): string | null {
  if (isBlank(raw)) return MSG.required;
  const n = Number(raw);
  if (!Number.isFinite(n)) return MSG.sunNumber;
  if (n < 0 || n > 24) return MSG.sunRange;
  return null;
}

export interface AnalyzeInput {
  cityId: unknown;
  spaceType: unknown;
  area: unknown;
  sunHours: unknown;
  watering: unknown;
}

export function validateAnalyzeFields(input: AnalyzeInput): FieldErrors {
  const errors: FieldErrors = {};
  if (isBlank(input.cityId) || !Number.isInteger(Number(input.cityId))) errors.cityId = MSG.city;
  if (isBlank(input.spaceType) || !SPACE_TYPES.includes(input.spaceType as never))
    errors.spaceType = MSG.spaceType;
  const a = validateArea(input.area);
  if (a) errors.area = a;
  const s = validateSunHours(input.sunHours);
  if (s) errors.sunHours = s;
  if (isBlank(input.watering) || !WATERING.includes(input.watering as never)) errors.watering = MSG.watering;
  return errors;
}

/** تحقق من ملف صورة (نوعه وحجمه) */
export function validatePhoto(file: { type: string; size: number } | null | undefined): string | null {
  if (!file || file.size === 0) return MSG.photoRequired;
  if (!ALLOWED_PHOTO_TYPES.includes(file.type as never)) return MSG.photoType;
  if (file.size > MAX_PHOTO_BYTES) return MSG.photoSize;
  return null;
}

// ---------- نموذجا الدخول وإنشاء الحساب ----------

export function validateEmail(v: string): string | null {
  if (isBlank(v)) return MSG.emailRequired;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? null : MSG.email;
}

/** كلمة مرور الدخول: مطلوبة فقط، دون شرط طول أو محتوى حتى تعمل الحسابات القديمة */
export function validateSigninPassword(v: string): string | null {
  return v.length === 0 ? MSG.passwordRequired : null;
}

/**
 * كلمة مرور حساب جديد، مطابقةً لشرط Supabase («Letters and digits»): رسالة واحدة بالترتيب:
 * فارغة، ثم أقل من 8، ثم بلا حرف لاتيني، ثم بلا رقم.
 */
export function validateNewPassword(v: string): string | null {
  if (v.length === 0) return MSG.passwordRequired;
  if (v.length < 8) return MSG.passwordShort;
  if (!/[A-Za-z]/.test(v)) return MSG.passwordNeedsLetter;
  if (!/[0-9]/.test(v)) return MSG.passwordNeedsDigit;
  return null;
}

export function validateConfirm(confirm: string, password: string): string | null {
  if (confirm.length === 0) return MSG.confirmRequired;
  return confirm === password ? null : MSG.passwordMatch;
}

export interface AuthValues {
  email: string;
  password: string;
  confirm: string;
}

/** أخطاء نموذج الدخول أو إنشاء الحساب لكل خانة (رسالة واحدة لكل خانة) */
export function validateAuthForm(mode: "signin" | "signup", v: AuthValues): FieldErrors {
  const errors: FieldErrors = {};
  const email = validateEmail(v.email);
  if (email) errors.email = email;
  const password = mode === "signup" ? validateNewPassword(v.password) : validateSigninPassword(v.password);
  if (password) errors.password = password;
  if (mode === "signup") {
    const confirm = validateConfirm(v.confirm, v.password);
    if (confirm) errors.confirm = confirm;
  }
  return errors;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

/** المسار يجب أن يكون داخل مجلد المستخدم وبالشكل <uid>/<uuid>.<ext> */
export function isOwnPhotoPath(path: unknown, userId: string): path is string {
  if (typeof path !== "string") return false;
  const m = path.match(/^([0-9a-f-]{36})\/([0-9a-f-]{36})\.(jpg|png|webp)$/i);
  return !!m && m[1] === userId && isUuid(m[2]);
}
