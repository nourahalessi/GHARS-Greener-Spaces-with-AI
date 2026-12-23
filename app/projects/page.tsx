/**
 * صفحة «مشاريعي» (/projects): قائمة مشاريع المستخدم مع حالة متابعة كل مشروع.
 * دورها في المنصة: لوحة المستخدم التي تربط الوظائف الثلاث، وتنبّه إلى المشاريع المتأخرة في المتابعة.
 * الفكرة: مكوّن خادم يجلب المشاريع وأحدث صورها (أو بيانات وضع العرض)، ويحسب الأيام منذ آخر صورة،
 * ويُبرز المشروع الذي مرّ على آخر صوره 14 يومًا أو أكثر.
 * مرتبطة بـ: lib/projects.ts (حساب التأخر والعناوين)، و lib/demo-store.ts (مشاريع وضع العرض).
 */
import Link from "next/link";
import { IMAGE_CREDITS } from "@/lib/image-credits";
import { FolderOpen, PlusCircle, Sprout, TrendingUp, BellRing, CalendarDays } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  CLIMATE_LABELS,
  RATING_LABELS,
  type Climate,
  type Rating,
  type SpaceType,
  type Watering,
} from "@/lib/constants";
import { formatDate, one, projectTitle, staleness } from "@/lib/projects";
import { Alert, PageTitle, RatingBadge } from "@/components/ui";
import Image from "next/image";
import { DEMO_CITIES, isDemo } from "@/lib/demo";
import { demoPhotos, demoPlan, demoProjects } from "@/lib/demo-store";

export const metadata = { title: "مشاريعي | غرس" };
export const dynamic = "force-dynamic";

interface Row {
  id: string;
  space_type: SpaceType;
  area: number;
  sun_hours: number;
  watering: Watering;
  rating: Rating | null;
  created_at: string;
  cities: { name: string; climate: Climate } | { name: string; climate: Climate }[] | null;
  project_plants: { plant_id: number }[];
  growth_photos: { uploaded_at: string }[];
}

async function loadDemo(): Promise<Row[]> {
  const list = await demoProjects();
  return Promise.all(
    list.map(async (p) => ({
      ...p,
      cities: DEMO_CITIES.find((c) => c.id === p.city_id) ?? null,
      project_plants: (await demoPlan(p.id)).map((r) => ({ plant_id: r.plant.id })),
      growth_photos: demoPhotos(p).map((g) => ({ uploaded_at: g.uploaded_at })),
    })),
  );
}

const photoCount = (n: number) =>
  n === 0 ? "لا صور" : n === 1 ? "صورة واحدة" : n === 2 ? "صورتان" : `${n} صور`;

export default async function ProjectsPage() {
  let projects: Row[];
  let error: unknown = null;
  if (isDemo) {
    projects = await loadDemo();
  } else {
    const supabase = await createClient();
    const res = await supabase
      .from("projects")
      .select(
        "id, space_type, area, sun_hours, watering, rating, created_at, cities(name, climate), project_plants(plant_id), growth_photos(uploaded_at)",
      )
      .order("created_at", { ascending: false });
    projects = (res.data ?? []) as unknown as Row[];
    error = res.error;
  }

  return (
    <div className="page">
      <PageTitle
        eyebrow="لوحة مساحاتك"
        image={IMAGE_CREDITS.roof.src}
        title="مشاريعي"
        subtitle="كل مساحاتك الخضراء وخطط الغرس والمتابعة في مكان واحد."
        action={
          <Link href="/analyze" className="btn-light">
            <PlusCircle className="h-4 w-4" aria-hidden />
            مشروع جديد
          </Link>
        }
      />

      {!!error && <Alert tone="error">تعذّر تحميل مشاريعك، حدّث الصفحة.</Alert>}

      {/* لا مشاريع: رسالة بسيطة في منتصف مكان الشبكة مع زر «مشروع جديد» نفسه */}
      {!error && projects.length === 0 && (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <span className="icon-chip mb-4 h-16 w-16">
            <FolderOpen className="h-8 w-8" aria-hidden />
          </span>
          <h2 className="mb-2 font-display text-h3 font-bold text-forest">لا توجد مشاريع بعد</h2>
          <p className="mb-6 max-w-md text-muted">ابدأ بتحليل أول مساحة لديك، وستظهر مشاريعك هنا.</p>
          <Link href="/analyze" className="btn-primary">
            <PlusCircle className="h-4 w-4" aria-hidden />
            مشروع جديد
          </Link>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => {
          const city = one(p.cities);
          const last = p.growth_photos
            .map((g) => g.uploaded_at)
            .sort()
            .at(-1);
          const { days, stale } = staleness(last);
          const stats = [
            ["المناخ", city ? CLIMATE_LABELS[city.climate] : "—"],
            ["المساحة", `${Number(p.area)} م²`],
            ["الشمس", `${Number(p.sun_hours)} ساعات`],
            ["صور المتابعة", photoCount(p.growth_photos.length)],
          ];
          return (
            <article
              key={p.id}
              className="card group flex flex-col overflow-hidden p-0 transition hover:-translate-y-1"
            >
              {/* صورة نوع المساحة (زخرفية: نوع المساحة مكتوب في العنوان) */}
              <div className="relative p-3 pb-0">
                <div className="relative h-48 overflow-hidden rounded-3xl bg-tint">
                  <Image
                    src={IMAGE_CREDITS[p.space_type].src}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 330px, (min-width: 768px) 50vw, 100vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                {p.rating && (
                  <span className="absolute left-6 top-6 rounded-full shadow-[var(--shadow-soft)]">
                    <RatingBadge rating={p.rating} label={RATING_LABELS[p.rating]} />
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-4 p-5">
                <div>
                  <h2 className="font-display text-h4 font-bold text-forest">
                    {projectTitle(p.space_type, city?.name)}
                  </h2>
                  <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                    أُنشئ في {formatDate(p.created_at)}
                  </p>
                </div>
                <dl className="grid grid-cols-2 gap-2">
                  {stats.map(([k, v]) => (
                    <div key={k} className="tile">
                      <dt className="text-xs text-muted">{k}</dt>
                      <dd className="mt-1 text-sm font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                {stale && days !== null && (
                  <p className="flex items-center gap-2 rounded-2xl bg-sand px-3 py-2 text-xs font-medium text-forest">
                    <BellRing className="h-3.5 w-3.5 shrink-0 text-leaf" aria-hidden />
                    مرّ {days} يومًا دون صورة متابعة جديدة.
                  </p>
                )}
              </div>
              <div className="mt-auto flex gap-2 border-t border-line p-4">
                <Link href={`/projects/${p.id}/plan`} className="btn-primary flex-1 px-3 py-2 text-sm">
                  <Sprout className="h-4 w-4 text-sprout" aria-hidden />
                  خطة الغرس
                </Link>
                <Link href={`/projects/${p.id}/growth`} className="btn-secondary flex-1 px-3 py-2 text-sm">
                  <TrendingUp className="h-4 w-4 text-leaf" aria-hidden />
                  المتابعة
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
