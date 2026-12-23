/**
 * حقل اختيار صورة مع معاينة وتحقق فوري من النوع والحجم.
 * دوره في المنصة: يُستخدم في المحلّل البيئي (صورة المساحة) وراصد النمو (صور المتابعة).
 * الفكرة: يعرض معاينة محلية للصورة المختارة، ويتحقق منها فورًا، ويعرض رسالة الخطأ العربية تحت الحقل.
 * مرتبطة بـ: lib/validation.ts (validatePhoto)، و app/analyze/AnalyzeForm.tsx و GrowthClient.tsx.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { validatePhoto } from "@/lib/validation";
import { FieldError } from "./ui";

/** حقل اختيار صورة مع معاينة وتحقق فوري من النوع والحجم */
export default function PhotoInput({
  id,
  label,
  file,
  onChange,
  error,
  onError,
}: {
  id: string;
  label?: string;
  file: File | null;
  onChange: (f: File | null) => void;
  error?: string;
  onError: (msg: string | undefined) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    const err = validatePhoto(f);
    if (err) {
      onError(err);
      onChange(null);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    onError(undefined);
    onChange(f);
  }

  // الحقل الحقيقي مخفي بصريًا (sr-only)، واسمه المقروء = العنوان الظاهر + التعليمات داخل منطقة الإفلات
  const labelledBy = [label ? `${id}-label` : null, `${id}-hint`].filter(Boolean).join(" ");
  return (
    <div>
      {label && (
        <span id={`${id}-label`} className="field-label">
          {label}
        </span>
      )}
      <label
        htmlFor={id}
        className={`dots group flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed p-8 text-center transition hover:border-leaf hover:bg-tint-leaf has-[+input:focus-visible]:outline-3 has-[+input:focus-visible]:outline-offset-3 has-[+input:focus-visible]:outline-leaf ${
          error ? "border-forest bg-tint" : "border-field bg-cream/70"
        }`}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt={`معاينة الصورة التي اخترتها${file ? `: ${file.name}` : ""}`}
            className="max-h-60 rounded-2xl object-contain shadow-md"
          />
        ) : (
          <span className="arch mb-1 grid h-20 w-16 place-items-center bg-forest transition group-hover:-translate-y-1">
            <ImagePlus className="h-6 w-6 text-sprout" aria-hidden />
          </span>
        )}
        <span id={`${id}-hint`} className="flex flex-col items-center gap-1">
          <span className="text-sm font-bold text-forest">
            {file ? "تغيير الصورة" : "اضغط لاختيار صورة أو التقاطها"}
          </span>
          <span className="text-xs text-muted">
            <span lang="en" dir="ltr">
              JPG
            </span>{" "}
            أو{" "}
            <span lang="en" dir="ltr">
              PNG
            </span>{" "}
            أو{" "}
            <span lang="en" dir="ltr">
              WEBP
            </span>{" "}
            — بحد أقصى 5 ميغابايت
          </span>
        </span>
      </label>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={handle}
        aria-labelledby={labelledBy}
        aria-invalid={!!error}
        aria-required="true"
        aria-describedby={error ? `${id}-error` : undefined}
      />
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
