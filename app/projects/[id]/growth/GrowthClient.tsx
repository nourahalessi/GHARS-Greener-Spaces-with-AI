/**
 * واجهة راصد النمو: رفع صور المتابعة، وعرضها بترتيب زمني، ومقارنة أحدث صورتين.
 * دورها في المنصة: الوظيفة الثالثة (راصد النمو).
 * الفكرة: يتحقق من الصورة، ويرفعها إلى التخزين، ويسجّلها عبر /api/growth، ثم يطلب من /api/compare
 * تقرير المقارنة (وصف التغيّر وحالة النباتات وثلاث نصائح) ويعرضه تحت الصورة الأحدث.
 * مرتبطة بـ: app/api/compare/route.ts، و lib/upload.ts.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, BellRing, CalendarDays, Columns2, Images, Upload } from "lucide-react";
import type { ComparisonReport, GrowthPhoto } from "@/lib/types";
import { postJson, uploadPhoto } from "@/lib/upload";
import { MSG, validatePhoto } from "@/lib/validation";
import { formatDate, staleness } from "@/lib/projects";
import { STALE_DAYS } from "@/lib/constants";
import { isDemo } from "@/lib/demo";
import { AiLoading, Alert, FieldError, Spinner } from "@/components/ui";
import PhotoInput from "@/components/PhotoInput";

type PhotoWithUrl = GrowthPhoto & { url: string | null };

const photoWord = (n: number) => (n === 1 ? "صورة واحدة" : n === 2 ? "صورتان" : `${n} صور`);
const daysBetween = (a: string, b: string) =>
  Math.round(Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000);
const firstSentence = (t: string) => t.split(/(?<=[.!؟])\s/)[0];
/** صيغة عربية لعدد الأيام: يوم واحد، يومان، 3 أيام، 11 يومًا */
const daysWord = (n: number) =>
  n === 1 ? "يوم واحد" : n === 2 ? "يومان" : n >= 3 && n <= 10 ? `${n} أيام` : `${n} يومًا`;

export default function GrowthClient({
  projectId,
  photos,
  staleDays,
}: {
  projectId: string;
  photos: PhotoWithUrl[];
  staleDays: number | null;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState<string | undefined>();
  const [uploading, setUploading] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [compareError, setCompareError] = useState<string | null>(null);
  // وضع العرض: الصور المرفوعة لا تُحفظ، فنعدّها ونعرض التقرير محليًا
  const [extraUploads, setExtraUploads] = useState(0);
  const [demoReport, setDemoReport] = useState<ComparisonReport | null>(null);
  const totalPhotos = photos.length + extraUploads;

  const [newer, older] = photos;

  // معلومات بطاقة «مقارنة التطور»: تاريخ آخر صورة، والأيام المتبقية حتى تذكير المتابعة (14 يومًا)
  // في وضع العرض لا تُحفظ الصور المرفوعة، فنعدّ آخر رفع محلي صورةَ اليوم.
  const lastAt = extraUploads > 0 ? new Date().toISOString() : (newer?.uploaded_at ?? null);
  const { days: sinceLast } = staleness(lastAt);
  const untilReminder = sinceLast === null ? null : Math.max(0, STALE_DAYS - sinceLast);
  const reminderProgress = sinceLast === null ? 0 : Math.min(100, Math.round((sinceLast / STALE_DAYS) * 100));
  const report = demoReport ?? newer?.comparison_report ?? null;

  async function compare() {
    setCompareError(null);
    if (totalPhotos < 2) {
      setCompareError(MSG.compareNeedsTwo); // تحقق في الواجهة، والخادم يتحقق مجددًا
      return;
    }
    await runCompare();
  }

  async function runCompare(count = totalPhotos) {
    setComparing(true);
    const { ok, data } = await postJson<{ report?: ComparisonReport; error?: string; demo?: boolean }>(
      "/api/compare",
      {
        projectId,
        photoCount: count,
      },
    );
    setComparing(false);
    if (!ok) {
      setCompareError(data.error ?? "عذرًا، تعذّر إعداد تقرير المقارنة الآن. أعد المحاولة لاحقًا.");
      return;
    }
    if (data.demo && data.report) setDemoReport(data.report);
    setSuccess("تم رفع صورة المتابعة بنجاح وإصدار تقرير المقارنة الجديد.");
    router.refresh();
  }

  async function onUpload(e: React.FormEvent) {
    e.preventDefault();
    setSuccess(null);
    setError(null);
    setCompareError(null);
    const pe = validatePhoto(file);
    if (pe) {
      setPhotoError(pe);
      return;
    }
    setUploading(true);
    try {
      const photoPath = await uploadPhoto(file!);
      const { ok, data } = await postJson<{
        photoCount?: number;
        message?: string;
        error?: string;
        fieldErrors?: Record<string, string>;
      }>("/api/growth", { projectId, photoPath });
      if (!ok) {
        if (data.fieldErrors?.photo) setPhotoError(data.fieldErrors.photo);
        setError(data.error ?? "تعذّر رفع الصورة، أعد المحاولة");
        return;
      }
      setSuccess(data.message ?? "تم رفع صورة المتابعة بنجاح.");
      setFile(null);
      if (isDemo) setExtraUploads((n) => n + 1);
      router.refresh();
      if ((data.photoCount ?? 0) >= 2) await runCompare(data.photoCount); // مقارنة تلقائية
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-8">
      {staleDays !== null && (
        <Alert
          tone="warning"
          action={
            <a
              href="#upload"
              className="inline-flex min-h-11 items-center rounded-full bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover"
            >
              ارفع صورة الآن
            </a>
          }
        >
          مرّ {staleDays} يومًا دون صورة جديدة — صوّر نباتاتك الآن لتتابع نموها.
        </Alert>
      )}

      {success && <Alert tone="success">{success}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <section className="grid gap-6 lg:grid-cols-3">
        <form
          id="upload"
          onSubmit={onUpload}
          noValidate
          className="card scroll-mt-28 space-y-5 p-6 sm:p-8 lg:col-span-2"
        >
          <div>
            <h2 className="font-display text-h3 font-bold text-forest">رفع صورة متابعة جديدة</h2>
            <p className="mt-1 text-sm text-muted">
              التقط الصورة من الزاوية نفسها تقريبًا لتكون المقارنة أدق.
            </p>
          </div>
          <PhotoInput
            id="growth-photo"
            label="صورة المتابعة الجديدة"
            file={file}
            onChange={setFile}
            error={photoError}
            onError={setPhotoError}
          />
          <button type="submit" className="btn-primary w-full" disabled={uploading || comparing}>
            {uploading ? (
              <Spinner label="جارٍ الرفع…" />
            ) : (
              <>
                <Upload className="h-4 w-4" aria-hidden />
                ارفع الصورة
              </>
            )}
          </button>
        </form>

        <div className="forest-light relative flex flex-col gap-2 overflow-hidden rounded-4xl p-6 text-white sm:p-8">
          <div className="light-rays pointer-events-none absolute inset-0" aria-hidden />
          <span className="relative mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-sprout text-deep">
            <Columns2 className="h-5 w-5" aria-hidden />
          </span>
          <h2 className="relative font-display text-h3 font-bold">مقارنة التطور</h2>
          <dl className="relative mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3 rounded-2xl bg-white/10 px-4 py-3">
              <CalendarDays className="mt-1 h-4 w-4 shrink-0 text-sprout" aria-hidden />
              <div>
                <dt className="text-white/85">آخر صورة</dt>
                <dd className="font-bold">
                  {lastAt ? (
                    <>
                      {formatDate(lastAt)}
                      <span className="font-normal text-white/85">
                        {" "}
                        · {sinceLast === 0 ? "اليوم" : `منذ ${daysWord(sinceLast ?? 0)}`}
                      </span>
                    </>
                  ) : (
                    "لا توجد صور بعد"
                  )}
                </dd>
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-3">
              <div className="flex items-start gap-3">
                <BellRing className="mt-1 h-4 w-4 shrink-0 text-sprout" aria-hidden />
                <div>
                  <dt className="text-white/85">التذكير القادم</dt>
                  <dd className="font-bold">
                    {untilReminder === null
                      ? "يبدأ بعد أول صورة"
                      : untilReminder === 0
                        ? "حان الآن: ارفع صورة جديدة"
                        : `بعد ${daysWord(untilReminder)}`}
                  </dd>
                </div>
              </div>
              {untilReminder !== null && (
                <div
                  className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"
                  role="progressbar"
                  aria-label={`مضى ${sinceLast} من ${STALE_DAYS} يومًا حتى التذكير`}
                  aria-valuemin={0}
                  aria-valuemax={STALE_DAYS}
                  aria-valuenow={Math.min(sinceLast ?? 0, STALE_DAYS)}
                >
                  <div
                    className={`h-full rounded-full ${untilReminder === 0 ? "bg-white" : "bg-sprout"}`}
                    style={{ width: `${reminderProgress}%` }}
                  />
                </div>
              )}
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-white/10 px-4 py-3">
              <Images className="mt-1 h-4 w-4 shrink-0 text-sprout" aria-hidden />
              <div>
                <dt className="text-white/85">عدد الصور المسجّلة</dt>
                <dd className="font-bold">{photoWord(totalPhotos)}</dd>
              </div>
            </div>
          </dl>
          <div className="relative mt-auto pt-6">
            <button
              type="button"
              className="btn-light w-full"
              onClick={compare}
              disabled={comparing || uploading}
              aria-describedby={compareError ? "compare-error" : undefined}
            >
              <Columns2 className="h-4 w-4" aria-hidden />
              قارن أحدث صورتين
            </button>
            {/* منطقة aria-live موجودة دائمًا؛ الخلفية البيضاء تظهر مع الرسالة فقط */}
            <div className={compareError ? "mt-3 rounded-2xl bg-white px-3 py-1" : undefined}>
              <FieldError id="compare-error" message={compareError ?? undefined} />
            </div>
          </div>
        </div>
      </section>

      {comparing && <AiLoading text="يقارن راصد النمو بين أحدث صورتين…" />}

      {newer && older && (
        <section className="card">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-h3 font-bold text-forest">مقارنة قبل وبعد (أحدث صورتين)</h2>
            <span className="rounded-full bg-forest px-3 py-1 text-xs font-bold text-sprout">
              فارق {daysBetween(newer.uploaded_at, older.uploaded_at)} يومًا
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { p: older, label: "قبل" },
              { p: newer, label: "بعد (الأحدث)" },
            ].map(({ p, label }) => (
              <figure key={p.id}>
                <figcaption className="mb-2 flex justify-between text-xs font-medium">
                  <span className="rounded-full bg-tint-leaf px-3 py-1 font-bold text-forest">{label}</span>
                  <span className="text-muted">{formatDate(p.uploaded_at)}</span>
                </figcaption>
                <Photo p={p} className="aspect-[2/1]" />
              </figure>
            ))}
          </div>
        </section>
      )}

      {report && !comparing && (
        <section className="card">
          <h2 className="mb-5 flex items-center gap-3 border-b border-line pb-4 font-display text-h3 font-bold text-forest">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-tint-leaf">
              <BarChart3 className="h-5 w-5 text-leaf" aria-hidden />
            </span>
            {demoReport ? "تقرير المقارنة الجديد" : "تقرير المقارنة"}
          </h2>
          <Report r={report} />
        </section>
      )}

      <section>
        <h2 className="mb-6 font-display text-h3 font-bold text-forest">الخط الزمني للنمو</h2>
        {photos.length === 0 ? (
          <p className="card text-center text-muted">لا توجد صور بعد.</p>
        ) : (
          <ol className="relative space-y-5 border-r-2 border-dashed border-line-leaf pr-6">
            {photos.map((p, i) => {
              const isFirst = i === photos.length - 1;
              const badge = isFirst ? "صورة البداية" : i === 0 ? "الأحدث" : `صورة ${photos.length - i}`;
              const caption = isFirst
                ? "هذه نقطة البداية لمشروعك وتجهيز الأحواض."
                : p.comparison_report
                  ? firstSentence(p.comparison_report.change)
                  : "لا يوجد تقرير مقارنة لهذه الصورة بعد.";
              return (
                <li key={p.id} className="relative">
                  <span
                    className={`absolute -right-[33px] top-8 h-4 w-4 rounded-full ring-4 ring-white ${i === 0 ? "bg-leaf" : "bg-forest"}`}
                    aria-hidden
                  />
                  <article className="card flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center">
                    <Photo p={p} className="aspect-[3/2] w-full shrink-0 sm:w-40" />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-forest">{formatDate(p.uploaded_at)}</h3>
                      <p className="mt-1 text-sm leading-7">{caption}</p>
                    </div>
                    <span
                      className={`self-start rounded-full px-3 py-1 text-xs font-bold ${
                        i === 0 ? "bg-forest text-sprout" : "bg-tint-leaf text-forest"
                      }`}
                    >
                      {badge}
                    </span>
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}

function Photo({ p, className }: { p: PhotoWithUrl; className: string }) {
  return p.url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={p.url}
      alt={`صورة المتابعة بتاريخ ${formatDate(p.uploaded_at)}`}
      className={`rounded-2xl border border-line bg-tint object-cover ${className}`}
      loading="lazy"
    />
  ) : (
    <div className={`grid place-items-center rounded-2xl bg-tint text-xs text-muted ${className}`}>
      تعذّر عرض الصورة
    </div>
  );
}

function Report({ r }: { r: ComparisonReport }) {
  return (
    <div className="grid gap-3 text-sm leading-7 md:grid-cols-3">
      <div className="tile p-5">
        <h3 className="mb-2 text-sm font-bold text-leaf-ink">التغيّر الملحوظ</h3>
        <p>{r.change}</p>
      </div>
      <div className="tile p-5">
        <h3 className="mb-2 text-sm font-bold text-leaf-ink">حالة النباتات</h3>
        <p>{r.plant_status}</p>
      </div>
      <div className="tile bg-tint-leaf p-5">
        <h3 className="mb-2 text-sm font-bold text-leaf-ink">3 نصائح للعناية</h3>
        <ol className="list-inside list-decimal">
          {r.tips.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
