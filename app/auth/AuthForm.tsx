/**
 * نموذجا الدخول وإنشاء الحساب بالبريد الإلكتروني وكلمة المرور عبر Supabase Auth.
 * دوره في المنصة: البنية العامة، ويحدّد من يصل إلى المشاريع وأدواتها.
 * الفكرة: تبويبان بنموذجين منفصلين؛ رسائل الخطأ تظهر بعد مغادرة الخانة أو الإرسال وتتحدّث أثناء الكتابة،
 * ولا يُرسل طلب إلى Supabase إلا إذا صحّت كل الخانات، وتُترجم أخطاؤه إلى رسائل عربية.
 * مرتبطة بـ: lib/validation.ts (شروط الخانات)، و lib/auth-errors.ts (ترجمة أخطاء Supabase).
 */
"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isDemo } from "@/lib/demo";
import { MSG, validateAuthForm, type AuthValues, type FieldErrors } from "@/lib/validation";
import { AUTH_MSG, translateAuthError } from "@/lib/auth-errors";
import { AlertCircle, Camera, Eye, EyeOff, Lock, Mail, ShieldCheck, Sprout, TrendingUp } from "lucide-react";
import { Alert, FieldError, Spinner } from "@/components/ui";

type Mode = "signin" | "signup";
type Field = keyof AuthValues;

const EMPTY: AuthValues = { email: "", password: "", confirm: "" };
const FIELDS: Field[] = ["email", "password", "confirm"];

export default function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/projects";

  const [mode, setMode] = useState<Mode>(params.get("mode") === "signup" ? "signup" : "signin");
  const [values, setValues] = useState<AuthValues>(EMPTY);
  // تظهر رسالة الخانة بعد مغادرتها إن كتب فيها المستخدم (touched)، أو بعد محاولة الإرسال (submitted)
  const [dirty, setDirty] = useState<Partial<Record<Field, boolean>>>({});
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  // أخطاء يعيدها Supabase لخانة محددة، وتُمسح عند تعديل الخانة
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(
    params.get("error") === "callback" ? "تعذّر تأكيد الحساب، الرابط غير صالح أو منتهي الصلاحية" : null,
  );
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // زر العين: إظهار كلمة المرور أو إخفاؤها لكل خانة على حدة
  const [visible, setVisible] = useState<Partial<Record<Field, boolean>>>({});

  // الأخطاء تُحسب من القيم الحالية، فتتحدّث أثناء الكتابة (ومنها خانة التأكيد عند تغيير كلمة المرور)
  const liveErrors = validateAuthForm(mode, values);
  const shownError = (f: Field) => serverErrors[f] ?? (touched[f] || submitted ? liveErrors[f] : undefined);
  const inputId = (f: Field) => `${mode}-${f}`;

  function focusField(f: Field) {
    requestAnimationFrame(() => document.getElementById(inputId(f))?.focus());
  }

  function switchMode(m: Mode) {
    setMode(m);
    setValues(EMPTY);
    setDirty({});
    setTouched({});
    setSubmitted(false);
    setServerErrors({});
    setFormError(null);
    setSuccess(null);
    setVisible({});
  }

  function change(f: Field, v: string) {
    setValues((prev) => ({ ...prev, [f]: v }));
    setDirty((prev) => ({ ...prev, [f]: true }));
    setServerErrors((prev) => {
      if (!prev[f]) return prev;
      const rest = { ...prev };
      delete rest[f];
      return rest;
    });
    setFormError(null);
  }

  function blur(f: Field) {
    if (dirty[f]) setTouched((prev) => ({ ...prev, [f]: true }));
  }

  function showServerError(err: { message?: string; code?: string }) {
    const r = translateAuthError(err);
    if ("field" in r) {
      setServerErrors({ [r.field]: r.message });
      focusField(r.field);
    } else {
      setFormError(r.form);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSuccess(null);
    setSubmitted(true);

    const errs = validateAuthForm(mode, values);
    const first = FIELDS.find((f) => errs[f]);
    if (first) {
      // ننقل التركيز إلى أول خانة خاطئة ليسمع قارئ الشاشة رسالتها المرتبطة بها
      focusField(first);
      return;
    }

    const email = values.email.trim();
    const { password } = values;
    setLoading(true);
    if (isDemo) {
      // وضع العرض: نحاكي النجاح دون Supabase
      await new Promise((r) => setTimeout(r, 700));
      setLoading(false);
      setSuccess(
        mode === "signup"
          ? "تم إنشاء حسابك بنجاح! (وضع العرض) جارٍ تحويلك إلى مشاريعك…"
          : "تم تسجيل الدخول (وضع العرض). جارٍ تحويلك…",
      );
      setTimeout(() => router.push(next), 1200);
      return;
    }
    const supabase = createClient();
    try {
      if (mode === "signup") {
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${siteUrl}/auth/callback?next=/projects` },
        });
        if (error) return showServerError(error);
        // عند تفعيل حماية تعداد البريد، يعيد Supabase مستخدمًا بلا هويات إن كان البريد مسجّلًا
        if (data.user && data.user.identities?.length === 0) {
          setFormError(AUTH_MSG.alreadyRegistered);
          return;
        }
        if (data.session) {
          setSuccess("تم إنشاء حسابك بنجاح! جارٍ تحويلك إلى مشاريعك…");
          setTimeout(() => {
            router.push(next);
            router.refresh();
          }, 1200);
        } else {
          setSuccess("تم إنشاء حسابك بنجاح! أرسلنا رسالة تأكيد إلى بريدك، افتحها ثم سجّل الدخول.");
          setValues((prev) => ({ ...prev, password: "", confirm: "" }));
          setSubmitted(false);
          setTouched({});
          setDirty({});
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return showServerError(error);
        router.push(next);
        router.refresh();
      }
    } catch (err) {
      showServerError(err as Error);
    } finally {
      setLoading(false);
    }
  }

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      onClick={() => switchMode(m)}
      aria-pressed={mode === m}
      className={`min-h-11 flex-1 rounded-full text-sm transition ${
        mode === m ? "bg-white font-bold text-forest shadow-sm" : "font-medium text-white hover:bg-white/15"
      }`}
    >
      {label}
    </button>
  );

  const field = (
    f: Field,
    label: string,
    type: string,
    Icon: typeof Mail,
    placeholder: string,
    autoComplete: string,
    hint?: string,
  ) => {
    const id = inputId(f);
    const error = shownError(f);
    const isPassword = type === "password";
    const shown = isPassword && !!visible[f];
    const showHint = !!hint && !error;
    const describedBy = [error ? `${id}-error` : null, showHint ? `${id}-hint` : null]
      .filter(Boolean)
      .join(" ");
    return (
      <div>
        <label htmlFor={id} className="field-label text-white">
          {label}
        </label>
        <div className="relative">
          <Icon
            className={`pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 ${
              error ? "text-danger" : "text-sage"
            }`}
            aria-hidden
          />
          <input
            id={id}
            type={shown ? "text" : type}
            dir={type === "email" ? "ltr" : undefined}
            autoComplete={autoComplete}
            placeholder={placeholder}
            className={`field-input border-white/70 bg-white/90 pr-11 text-right hover:border-white focus:border-forest aria-[invalid=true]:border-danger aria-[invalid=true]:bg-white ${
              isPassword ? "pl-14" : ""
            }`}
            value={values[f]}
            onChange={(e) => change(f, e.target.value)}
            onBlur={() => blur(f)}
            aria-invalid={!!error}
            aria-required="true"
            aria-describedby={describedBy || undefined}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setVisible((prev) => ({ ...prev, [f]: !prev[f] }))}
              aria-pressed={shown}
              aria-controls={id}
              aria-label={`إظهار ${label}`}
              className="focus-forest absolute left-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-sage transition hover:bg-tint hover:text-forest"
            >
              {shown ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
            </button>
          )}
        </div>
        <FieldError id={`${id}-error`} message={error} tone="danger" />
        {showHint && (
          <p id={`${id}-hint`} className="mt-2 text-xs text-white">
            {hint}
          </p>
        )}
      </div>
    );
  };

  return (
    // البطاقة الزجاجية الشفافة (أبيض 10%، تمويه 16px) بالأسلوب نفسه لبطاقات «عن غرس»
    <div className="glass-clear text-halo grid gap-6 p-6 backdrop-blur-[16px] sm:p-8 lg:grid-cols-2 lg:gap-12">
      {/* الهوية: كاملة على الشاشة الكبيرة، والشعار والعنوان فقط على الجوال */}
      <aside className="flex flex-col items-center text-center text-white lg:items-start lg:justify-center lg:text-right">
        <Image src="/logo-white.png" alt="" width={89} height={64} priority className="h-12 w-auto lg:h-16" />
        <p className="mt-4 font-display text-h3 font-bold lg:mt-8 lg:text-h1">نحو مساحات أكثر اخضرارًا</p>
        <p className="mt-4 hidden max-w-sm text-sm leading-7 text-white lg:block">
          سجّل دخولك أو أنشئ حسابًا مجانيًا لتحلّل مساحتك، وتحفظ خطة الغرس، وتتابع نمو نباتاتك.
        </p>
        <ul className="mt-8 hidden space-y-3 text-sm text-white lg:block">
          {[
            { Icon: Camera, t: "المحلّل البيئي" },
            { Icon: Sprout, t: "المستشار الزراعي" },
            { Icon: TrendingUp, t: "راصد النمو" },
          ].map(({ Icon, t }) => (
            <li key={t} className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-white/10">
                <Icon className="h-4 w-4 text-white" aria-hidden />
              </span>
              {t}
            </li>
          ))}
        </ul>
      </aside>

      <div>
        <div className="mb-4 text-center">
          {/* عنوان الصفحة الوحيد (h1) */}
          <h1 className="font-display text-h2 font-bold text-white">
            {mode === "signin" ? "مرحبًا بعودتك" : "أنشئ حسابك في غرس"}
          </h1>
          <p className="mt-2 text-sm text-white">
            {mode === "signin"
              ? "سجّل دخولك بالبريد الإلكتروني وكلمة المرور لمتابعة مشاريعك."
              : "بالبريد الإلكتروني وكلمة مرور لحفظ مشاريعك ومتابعة نموها."}
          </p>
        </div>

        <div
          className="mb-4 flex gap-1 rounded-full border border-white/30 bg-white/10 p-1"
          role="group"
          aria-label="نوع الدخول"
        >
          {tab("signin", "تسجيل الدخول")}
          {tab("signup", "حساب جديد")}
        </div>

        <form
          key={mode}
          id={mode === "signin" ? "signin-form" : "signup-form"}
          onSubmit={onSubmit}
          noValidate
          className="space-y-4"
        >
          {success && <Alert tone="success">{success}</Alert>}

          {mode === "signin" ? (
            <>
              {field("email", "البريد الإلكتروني", "email", Mail, "name@example.com", "email")}
              {field("password", "كلمة المرور", "password", Lock, "••••••••", "current-password")}
            </>
          ) : (
            <>
              {field("email", "البريد الإلكتروني", "email", Mail, "name@example.com", "off")}
              {field(
                "password",
                "كلمة المرور",
                "password",
                Lock,
                "••••••••",
                "new-password",
                MSG.passwordHint,
              )}
              {field(
                "confirm",
                "تأكيد كلمة المرور",
                "password",
                ShieldCheck,
                "أعد كتابة كلمة المرور",
                "new-password",
              )}
            </>
          )}

          {formError && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-white/95 px-4 py-3 text-sm font-medium text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                <span className="sr-only">خطأ: </span>
                {formError}
              </span>
            </p>
          )}

          {/* زر أبيض بنص أخضر داكن: أوضح فوق الزجاج من الأخضر الداكن (تباين 10.6:1) */}
          <button
            type="submit"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-base font-bold text-forest shadow-[0_8px_20px_-10px_rgb(0_0_0/0.5)] transition hover:-translate-y-0.5 hover:bg-sprout disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={loading}
          >
            {loading ? <Spinner label="لحظة…" /> : mode === "signin" ? "دخول" : "إنشاء الحساب"}
          </button>
        </form>
      </div>
    </div>
  );
}
