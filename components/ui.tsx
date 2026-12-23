/**
 * مكوّنات واجهة مشتركة: التنبيه، والانتظار، ورسالة خطأ الحقل، وشارة التقييم، ورأس الصفحات الداخلية.
 * دورها في المنصة: البنية العامة، وتُستخدم في كل الصفحات والأدوات الثلاث.
 * الفكرة: مكوّنات عرض صغيرة تحفظ اتساق الشكل وإمكانية الوصول (role و aria-live ونص مخفي لقارئ الشاشة).
 * مرتبطة بـ: app/globals.css (الأصناف المشتركة)، و app/auth/AuthForm.tsx (رسالة الخطأ الحمراء FieldError).
 */
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  CircleDot,
  Info,
  Sprout,
  BellRing,
  TriangleAlert,
} from "lucide-react";

type Tone = "success" | "error" | "info" | "warning";

const TONES: Record<Tone, string> = {
  success: "border-line-leaf bg-tint-leaf text-forest",
  error: "border-forest/30 bg-white text-forest",
  info: "border-line bg-white text-ink",
  warning: "border-line-leaf bg-sand text-forest",
};
const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info, warning: BellRing };

/** رسالة تنبيه (نجاح/خطأ/معلومة/تذكير) بأيقونة */
export function Alert({ tone, children, action }: { tone: Tone; children: ReactNode; action?: ReactNode }) {
  const Icon = ICONS[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm leading-7 ${TONES[tone]}`}
    >
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tint-leaf">
        <Icon className="h-4 w-4 text-leaf" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <span
        className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        aria-hidden
      />
      {label && <span>{label}</span>}
    </span>
  );
}

/** حالة انتظار الذكاء الاصطناعي */
export function AiLoading({ text, hint = "قد يستغرق ذلك بضع ثوانٍ…" }: { text: string; hint?: string }) {
  return (
    <div className="card dots flex flex-col items-center gap-3 py-14 text-center" aria-live="polite">
      <span className="relative mb-2 grid h-20 w-20 place-items-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-tint-leaf" />
        <span className="absolute inset-1 animate-spin rounded-full border-2 border-dashed border-line-leaf [animation-duration:6s]" />
        <span className="relative grid h-14 w-14 place-items-center rounded-full bg-forest">
          <Sprout className="h-7 w-7 text-sprout" aria-hidden />
        </span>
      </span>
      <p className="font-display text-h4 font-bold text-forest">{text}</p>
      <p className="text-sm text-muted">{hint}</p>
    </div>
  );
}

/**
 * رسالة خطأ الحقل.
 * - الحاوية موجودة دائمًا (حتى وهي فارغة) لأن منطقة aria-live يجب أن تسبق ظهور النص كي يقرأه قارئ الشاشة.
 * - الحقل يربطها بـ aria-describedby={id} عند وجود خطأ.
 * - الخطأ لا يُعرف باللون وحده: أيقونة + كلمة «خطأ:» لقارئ الشاشة + نص الرسالة.
 */
export function FieldError({
  id,
  message,
  tone = "default",
}: {
  id: string;
  message?: string;
  /** danger: أحمر الأخطاء داخل شارة بيضاء شبه معتمة (نموذجا الدخول والتسجيل فوق الزجاج) */
  tone?: "default" | "danger";
}) {
  return (
    <div id={id} aria-live="polite" aria-atomic="true">
      {message && (
        <p
          className={
            tone === "danger"
              ? "field-error w-fit rounded-xl bg-white/95 px-3 py-1 text-danger shadow-sm"
              : "field-error"
          }
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
          <span className="sr-only">خطأ: </span>
          {message}
        </p>
      )}
    </div>
  );
}

/** يُرجع معرّف رسالة الخطأ لـ aria-describedby فقط عند وجود خطأ */
export const describedBy = (id: string, error?: string) => (error ? `${id}-error` : undefined);

/** شارة التقييم: النص + أيقونة مختلفة لكل مستوى (لا نعتمد على اللون وحده) */
export function RatingBadge({ rating, label }: { rating: string; label: string }) {
  const style =
    rating === "good"
      ? "bg-tint-leaf text-forest border border-line-leaf"
      : rating === "medium"
        ? "bg-sand text-forest border border-field/50"
        : "bg-white text-forest border border-forest/40";
  const Icon = rating === "good" ? CheckCircle2 : rating === "medium" ? CircleDot : TriangleAlert;
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${style}`}>
      <Icon className={`h-4 w-4 shrink-0 ${rating === "good" ? "text-leaf" : "text-forest"}`} aria-hidden />
      {label}
    </span>
  );
}

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * رأس الصفحات الداخلية: صورة عريضة قصيرة (نحو 240px) تحت طبقة خضراء داكنة،
 * وفوقها مسار التنقل وعنوان الصفحة (h1 الوحيد في الصفحة) ووصفها وإجراء اختياري.
 * الصورة زخرفية (alt="") والطبقة تضمن تباين النص الأبيض مهما كانت ألوان الصورة.
 */
export function PageTitle({
  title,
  subtitle,
  action,
  eyebrow,
  image,
  crumbs,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  eyebrow?: string;
  /** صورة الخلفية من public/images */
  image: string;
  /** مسار التنقل بعد «الرئيسية»؛ آخر عنصر هو الصفحة الحالية. الافتراضي: عنوان الصفحة */
  crumbs?: Crumb[];
}) {
  const trail: Crumb[] = [{ label: "الرئيسية", href: "/" }, ...(crumbs ?? [{ label: title }])];
  return (
    <div className="on-dark relative mb-8 flex min-h-60 overflow-hidden rounded-4xl text-white shadow-[var(--shadow-soft)]">
      <Image
        src={image}
        alt=""
        fill
        priority
        sizes="(min-width: 1152px) 1088px, 100vw"
        className="object-cover"
      />
      <div className="photo-overlay" aria-hidden />
      <div className="relative flex w-full flex-wrap items-end justify-between gap-6 px-6 py-8 sm:px-10">
        <div className="max-w-2xl">
          <nav aria-label="مسار التنقل" className="mb-4">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-white/85">
              {trail.map((c, i) => {
                const last = i === trail.length - 1;
                return (
                  <li key={i} className="flex items-center gap-1">
                    {c.href && !last ? (
                      <Link
                        href={c.href}
                        className="inline-flex min-h-11 items-center rounded-lg px-1 underline-offset-4 hover:text-white hover:underline"
                      >
                        {c.label}
                      </Link>
                    ) : (
                      <span
                        aria-current={last ? "page" : undefined}
                        className={last ? "px-1 font-bold text-sprout" : "px-1"}
                      >
                        {c.label}
                      </span>
                    )}
                    {!last && <ChevronLeft className="h-4 w-4 text-white/70" aria-hidden />}
                  </li>
                );
              })}
            </ol>
          </nav>
          {eyebrow && <p className="eyebrow-dark mb-3">{eyebrow}</p>}
          <h1 className="font-display text-h1 font-bold">{title}</h1>
          {subtitle && <p className="mt-2 text-white/85">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
