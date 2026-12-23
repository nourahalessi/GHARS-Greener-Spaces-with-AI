/**
 * نموذج المحلّل البيئي: صورة المساحة، ونوعها، ومساحتها، وساعات الشمس، وتوفر السقي.
 * دوره في المنصة: واجهة الوظيفة الأولى (المحلّل البيئي).
 * الفكرة: يتحقق من الحقول في المتصفح برسائل عربية تحت كل حقل، ثم يرفع الصورة إلى التخزين،
 * ويرسل مسارها مع الإجابات إلى /api/analyze، ثم ينتقل إلى خطة الغرس للمشروع الجديد.
 * مرتبطة بـ: lib/validation.ts (التحقق والرسائل)، و lib/upload.ts (رفع الصورة وإرسال الطلب).
 */
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { IMAGE_CREDITS } from "@/lib/image-credits";
import {
  CLIMATE_LABELS,
  RATING_LABELS,
  SPACE_LABELS,
  SPACE_TYPES,
  WATERING,
  WATERING_LABELS,
  type Rating,
} from "@/lib/constants";
import { validateAnalyzeFields, validatePhoto, type FieldErrors } from "@/lib/validation";
import { postJson, uploadPhoto } from "@/lib/upload";
import type { City } from "@/lib/types";
import { AiLoading, Alert, describedBy, FieldError, RatingBadge } from "@/components/ui";
import PhotoInput from "@/components/PhotoInput";
import { ArrowLeft, Check, CheckCircle2, Droplet, MapPin, Sprout } from "lucide-react";

interface AnalyzeResponse {
  project?: { id: string; rating: Rating; notes: string[] };
  fallback?: boolean;
  message?: string | null;
  error?: string;
  fieldErrors?: FieldErrors;
}

/** ينقل التركيز إلى أول حقل فيه خطأ (بترتيب ظهوره) ليسمع قارئ الشاشة رسالته المرتبطة به */
const FIELD_ORDER = ["photo", "spaceType", "area", "sunHours", "watering"];
function focusFirstError(errs: FieldErrors) {
  const key = FIELD_ORDER.find((k) => errs[k]);
  if (!key) return;
  requestAnimationFrame(() => {
    const el =
      document.getElementById(key) ?? document.querySelector<HTMLInputElement>(`input[name="${key}"]`);
    el?.focus();
  });
}

export default function AnalyzeForm({ city }: { city: City }) {
  const cityId = city.id;
  const [spaceType, setSpaceType] = useState("");
  const [area, setArea] = useState("");
  const [sunHours, setSunHours] = useState("");
  const [watering, setWatering] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const errs = validateAnalyzeFields({ cityId, spaceType, area, sunHours, watering });
    const pe = validatePhoto(photo);
    if (pe) errs.photo = pe;
    setErrors(errs);
    if (Object.keys(errs).length) {
      setFormError("راجع الحقول المحددة أدناه");
      focusFirstError(errs);
      return;
    }

    setLoading(true);
    try {
      const photoPath = await uploadPhoto(photo!);
      const { ok, data } = await postJson<AnalyzeResponse>("/api/analyze", {
        cityId,
        spaceType,
        area: Number(area),
        sunHours: Number(sunHours),
        watering,
        photoPath,
      });
      if (!ok || !data.project) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors);
          focusFirstError(data.fieldErrors);
        }
        setFormError(data.error ?? "عذرًا، لم نتمكن من إكمال التحليل الآن. أعد المحاولة بعد قليل.");
        return;
      }
      setResult(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setFormError((err as Error).message || "عذرًا، حدث خطأ غير متوقع. أعد المحاولة.");
    } finally {
      setLoading(false);
    }
  }

  if (loading)
    return (
      <AiLoading
        text="يحلّل غرس صورة مساحتك وإجاباتك…"
        hint="قد يستغرق ذلك بضع ثوانٍ، نتحقق من الإضاءة والمناخ."
      />
    );

  if (result?.project) {
    const { project } = result;
    return (
      <div className="space-y-5">
        <Alert tone="success">اكتمل التحليل بنجاح! هذا تقييم مساحتك.</Alert>
        {result.message && <Alert tone="info">{result.message}</Alert>}
        <div className="card overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-tint px-6 py-5 sm:px-8">
            <h2 className="flex items-center gap-3 font-display text-h3 font-bold text-forest">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-forest">
                <CheckCircle2 className="h-5 w-5 text-sprout" aria-hidden />
              </span>
              نتيجة تقييم المساحة
            </h2>
            <RatingBadge rating={project.rating} label={`التقييم: ${RATING_LABELS[project.rating]}`} />
          </div>
          <div className="p-6 sm:p-8">
            <h3 className="mb-4 font-bold text-forest">ملاحظات عملية</h3>
            <ul className="space-y-3">
              {project.notes.map((n, i) => (
                <li key={i} className="flex gap-3 rounded-2xl bg-cream px-4 py-3 leading-7">
                  <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-tint-leaf">
                    <Check className="h-3.5 w-3.5 text-leaf" aria-hidden />
                  </span>
                  <span>{n}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/projects/${project.id}/plan`} className="btn-primary">
                <Sprout className="h-4 w-4" aria-hidden />
                اعرض النباتات المقترحة
              </Link>
              <Link href="/projects" className="btn-secondary">
                العودة إلى مشاريعي
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const option = (checked: boolean) =>
    `flex cursor-pointer items-center justify-center gap-2 rounded-2xl border p-4 text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-leaf ${
      checked
        ? "border-leaf bg-tint-leaf font-bold text-forest shadow-[inset_0_0_0_1px_var(--color-leaf)]"
        : "border-field bg-cream/60 hover:border-forest hover:bg-white"
    }`;

  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-8 p-6 sm:p-10">
      {formError && <Alert tone="error">{formError}</Alert>}

      <div>
        <p className="flex items-center gap-3 rounded-2xl border border-line-leaf bg-tint-leaf px-4 py-3 text-sm font-bold text-forest">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white">
            <MapPin className="h-4 w-4 text-leaf" aria-hidden />
          </span>
          المدينة: {city.name} (مناخ {CLIMATE_LABELS[city.climate]})
        </p>
        <FieldError id="cityId-error" message={errors.cityId} />
      </div>

      <PhotoInput
        id="photo"
        label="صورة المكان"
        file={photo}
        onChange={setPhoto}
        error={errors.photo}
        onError={(m) => setErrors((p) => ({ ...p, photo: m ?? "" }))}
      />

      <fieldset aria-describedby={describedBy("spaceType", errors.spaceType)}>
        <legend className="field-label">1. نوع المساحة</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SPACE_TYPES.map((s) => {
            return (
              <label key={s} className={`${option(spaceType === s)} flex-col p-2 pb-4`}>
                <input
                  type="radio"
                  name="spaceType"
                  value={s}
                  className="sr-only"
                  checked={spaceType === s}
                  onChange={() => setSpaceType(s)}
                />
                {/* صورة نوع المساحة من public/images/spaces (زخرفية: الاسم مكتوب تحتها) */}
                <span className="relative block h-24 w-full overflow-hidden rounded-xl bg-tint">
                  <Image
                    src={IMAGE_CREDITS[s].src}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 170px, (min-width: 640px) 16vw, 30vw"
                    className="object-cover"
                  />
                </span>
                <span className="flex items-center gap-1">
                  {spaceType === s && <Check className="h-4 w-4 text-leaf" aria-hidden />}
                  {SPACE_LABELS[s]}
                </span>
              </label>
            );
          })}
        </div>
        <FieldError id="spaceType-error" message={errors.spaceType} />
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="area" className="field-label">
            2. المساحة (م²)
          </label>
          <input
            id="area"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder="مثال: 25"
            className="field-input"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            aria-invalid={!!errors.area}
            aria-required="true"
            aria-describedby={describedBy("area", errors.area)}
          />
          <FieldError id="area-error" message={errors.area} />
        </div>
        <div>
          <label htmlFor="sunHours" className="field-label">
            3. ساعات الشمس المباشرة يوميًا
          </label>
          <input
            id="sunHours"
            type="number"
            inputMode="decimal"
            step="0.5"
            placeholder="مثال: 6"
            className="field-input"
            value={sunHours}
            onChange={(e) => setSunHours(e.target.value)}
            aria-invalid={!!errors.sunHours}
            aria-required="true"
            aria-describedby={describedBy("sunHours", errors.sunHours)}
          />
          <FieldError id="sunHours-error" message={errors.sunHours} />
        </div>
      </div>

      <fieldset aria-describedby={describedBy("watering", errors.watering)}>
        <legend className="field-label">4. توفر السقي</legend>
        <div className="grid grid-cols-3 gap-3">
          {WATERING.map((w) => (
            <label key={w} className={option(watering === w)}>
              <input
                type="radio"
                name="watering"
                value={w}
                className="sr-only"
                checked={watering === w}
                onChange={() => setWatering(w)}
              />
              {/* الخيار المحدد يظهر بعلامة صح، لا بتغيّر اللون وحده */}
              {watering === w ? (
                <Check className="h-4 w-4 text-leaf" aria-hidden />
              ) : (
                <Droplet className="h-4 w-4 text-leaf" aria-hidden />
              )}
              {WATERING_LABELS[w]}
            </label>
          ))}
        </div>
        <FieldError id="watering-error" message={errors.watering} />
      </fieldset>

      <button type="submit" className="btn-primary w-full py-4 text-lg">
        حلّل مساحتي
        <ArrowLeft className="h-5 w-5" aria-hidden />
      </button>
    </form>
  );
}
