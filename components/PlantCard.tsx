/**
 * بطاقة عرض نبات: الاسم، والحجم، والشمس، والماء، وملاحظات العناية، ورقم صفحته في الدليل.
 * دورها في المنصة: الوظيفة الثانية (المستشار الزراعي) في صفحة خطة الغرس.
 * الفكرة: مكوّن عرض فقط، يتلقى النبات وسبب اختياره وترتيبه، مع إجراء اختياري (مثل زر الإضافة) وحالة الاختيار.
 * مرتبطة بـ: app/projects/[id]/plan/PlanClient.tsx، و lib/constants.ts (تسميات الماء).
 */
import { BookOpen, Droplet, Ruler, Sprout, Sun } from "lucide-react";
import { WATER_NEED_LABELS } from "@/lib/constants";
import type { Plant } from "@/lib/types";
import type { ReactNode } from "react";

/** بطاقة نبات: الاسم، الماء، الشمس، الحجم عند النضج، سبب الاختيار */
export default function PlantCard({
  plant,
  reason,
  rank,
  action,
  selected,
}: {
  plant: Plant;
  reason: string;
  rank?: number;
  action?: ReactNode;
  selected?: boolean;
}) {
  const badges = [
    { Icon: Droplet, label: "الماء", value: WATER_NEED_LABELS[plant.water_need] },
    { Icon: Sun, label: "الشمس", value: `${plant.sun_min}–${plant.sun_max} ساعات` },
  ];
  return (
    <article
      className={`card flex h-full flex-col gap-4 overflow-hidden p-0 transition hover:-translate-y-0.5 ${
        selected === false ? "opacity-70" : ""
      } ${selected ? "border-leaf shadow-[inset_0_0_0_1px_var(--color-leaf)]" : ""}`}
    >
      <header className="relative flex items-center gap-4 bg-tint px-5 pb-5 pt-6">
        <span className="arch grid h-16 w-14 shrink-0 place-items-end justify-center bg-forest pb-2">
          <Sprout className="h-7 w-7 text-sprout" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-h4 font-bold text-forest">{plant.name_ar}</h3>
          {/* الاسم العلمي لاتيني: lang="en" ليُنطق صحيحًا، و dir="ltr" لاتجاه الكتابة */}
          <p className="text-xs italic text-sage">
            <span lang="en" dir="ltr">
              {plant.scientific_name}
            </span>
          </p>
        </div>
        {rank !== undefined && (
          <span className="grid h-9 w-9 shrink-0 place-items-center self-start rounded-full bg-white font-display text-sm font-black text-forest">
            <span className="sr-only">الترتيب </span>
            {rank}
          </span>
        )}
      </header>

      {/* الماء والشمس شارتان متجاورتان، والحجم عند النضج سطر كامل تحتهما حتى لا ينكسر النص */}
      <dl className="flex flex-wrap gap-2 px-5 text-sm">
        {badges.map(({ Icon, label, value }) => (
          <div key={label} className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1">
            <Icon className="h-4 w-4 shrink-0 text-leaf" aria-hidden />
            <dt className="sr-only">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
        <div className="flex w-full items-start gap-2 rounded-2xl bg-cream px-3 py-2">
          <Ruler className="mt-1 h-4 w-4 shrink-0 text-leaf" aria-hidden />
          <dt className="shrink-0 text-muted">الحجم عند النضج:</dt>
          <dd className="font-medium">{plant.mature_size}</dd>
        </div>
      </dl>

      <div className="px-5">
        <p className="mb-1 text-xs font-bold text-leaf-ink">سبب الاختيار</p>
        <p className="text-sm leading-7">{reason}</p>
      </div>

      {plant.source_page != null && (
        <p className="flex items-center gap-2 px-5 text-xs text-muted">
          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden />
          المصدر: دليل نباتات الرياض، ص {plant.source_page}
        </p>
      )}

      {action ? (
        <div className="mt-auto border-t border-line bg-cream/50 px-5 py-3">{action}</div>
      ) : (
        <div className="pb-1" />
      )}
    </article>
  );
}
