/**
 * صفحة خطة الغرس لمشروع (/projects/[id]/plan).
 * دورها في المنصة: تعرض نتيجة المحلّل البيئي، وهي واجهة الوظيفة الثانية (المستشار الزراعي).
 * الفكرة: مكوّن خادم يتحقق من المعرّف، ويجلب المشروع وتقييمه والنباتات المحفوظة في خطته
 * (أو بيانات وضع العرض)، ثم يمرّرها إلى واجهة الاقتراح والاختيار.
 * مرتبطة بـ: app/projects/[id]/plan/PlanClient.tsx (الاقتراح والحفظ)، و components/PlantCard.tsx.
 */
import { notFound } from "next/navigation";
import { IMAGE_CREDITS } from "@/lib/image-credits";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";
import {
  CLIMATE_LABELS,
  RATING_LABELS,
  SPACE_LABELS,
  WATERING_LABELS,
  type Climate,
  type Rating,
  type SpaceType,
  type Watering,
} from "@/lib/constants";
import { one, projectTitle } from "@/lib/projects";
import { normalizePlant } from "@/lib/recommend";
import type { Plant } from "@/lib/types";
import { PageTitle, RatingBadge } from "@/components/ui";
import ProjectNav from "@/components/ProjectNav";
import PlanClient from "./PlanClient";
import { Check, Droplet, Sun } from "lucide-react";
import { DEMO_CITIES, isDemo } from "@/lib/demo";
import { demoPlan, demoProject } from "@/lib/demo-store";

async function load(id: string) {
  if (isDemo) {
    const p = await demoProject(id);
    if (!p) return null;
    return {
      project: { ...p, cities: DEMO_CITIES.find((c) => c.id === p.city_id) ?? null },
      savedPlan: await demoPlan(id),
    };
  }
  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id, space_type, area, sun_hours, watering, rating, notes, cities(name, climate)")
    .eq("id", id)
    .maybeSingle();
  if (!project) return null;
  const { data: saved } = await supabase
    .from("project_plants")
    .select("plant_id, reason, rank, plants(*)")
    .eq("project_id", id)
    .order("rank");
  const savedPlan = (saved ?? [])
    .map((r) => {
      const p = one(r.plants as unknown as Record<string, unknown> | Record<string, unknown>[] | null);
      return p ? { plant: normalizePlant(p) as Plant, reason: r.reason as string } : null;
    })
    .filter((x): x is { plant: Plant; reason: string } => !!x);
  return { project, savedPlan };
}

export const metadata = { title: "خطة الغرس | غرس" };
export const dynamic = "force-dynamic";

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const loaded = await load(id);
  if (!loaded) notFound();
  const { project, savedPlan } = loaded;

  const city = one(project.cities as unknown as { name: string; climate: Climate } | null);

  const rating = project.rating as Rating | null;

  return (
    <div className="page">
      <PageTitle
        eyebrow="المستشار الزراعي"
        image={IMAGE_CREDITS.yard.src}
        crumbs={[{ label: "مشاريعي", href: "/projects" }, { label: "خطة الغرس" }]}
        title={`خطة الغرس: ${projectTitle(project.space_type as SpaceType, city?.name)}`}
        subtitle="نباتات موثوقة تلائم مناخ الرياض وظروف مساحتك."
      />
      <ProjectNav id={id} active="plan" />

      <section className="card mb-10 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {rating && <RatingBadge rating={rating} label={`التقييم: ${RATING_LABELS[rating]}`} />}
          <span className="rounded-full bg-cream px-3 py-1">
            المناخ: {city ? CLIMATE_LABELS[city.climate] : "—"}
          </span>
          <span className="rounded-full bg-cream px-3 py-1">
            {SPACE_LABELS[project.space_type as SpaceType]} · {Number(project.area)} م²
          </span>
          <span className="flex items-center gap-2 rounded-full bg-cream px-3 py-1">
            <Sun className="h-4 w-4 text-leaf" aria-hidden />
            {Number(project.sun_hours)} ساعات شمس
          </span>
          <span className="flex items-center gap-2 rounded-full bg-cream px-3 py-1">
            <Droplet className="h-4 w-4 text-leaf" aria-hidden />
            سقي {WATERING_LABELS[project.watering as Watering]}
          </span>
        </div>
        {Array.isArray(project.notes) && project.notes.length > 0 && (
          <details className="group mt-4 border-t border-line pt-3">
            <summary className="cursor-pointer rounded-xl py-3 text-sm font-bold text-forest marker:text-leaf">
              ملاحظات التحليل
            </summary>
            <ul className="mt-2 space-y-2 text-sm leading-7">
              {(project.notes as string[]).map((n, i) => (
                <li key={i} className="flex gap-2">
                  <Check className="mt-2 h-3.5 w-3.5 shrink-0 text-leaf" aria-hidden />
                  {n}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <PlanClient projectId={id} savedPlan={savedPlan} />
    </div>
  );
}
