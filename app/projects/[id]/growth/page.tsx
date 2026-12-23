/**
 * صفحة متابعة نمو مشروع (/projects/[id]/growth).
 * دورها في المنصة: الوظيفة الثالثة (راصد النمو).
 * الفكرة: مكوّن خادم يتحقق من المعرّف، ويجلب المشروع وصور متابعته بروابط موقّعة مؤقتة من التخزين الخاص
 * (أو صور وضع العرض)، ثم يمرّرها إلى واجهة الرفع والمقارنة.
 * مرتبطة بـ: app/projects/[id]/growth/GrowthClient.tsx، و lib/demo-store.ts.
 */
import { notFound } from "next/navigation";
import { IMAGE_CREDITS } from "@/lib/image-credits";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";
import { PHOTO_BUCKET, type Climate, type SpaceType } from "@/lib/constants";
import { one, projectTitle, staleness } from "@/lib/projects";
import type { GrowthPhoto } from "@/lib/types";
import { PageTitle } from "@/components/ui";
import ProjectNav from "@/components/ProjectNav";
import GrowthClient from "./GrowthClient";
import { DEMO_CITIES, isDemo } from "@/lib/demo";
import { demoPhotos, demoProject } from "@/lib/demo-store";

type PhotoWithUrl = GrowthPhoto & { url: string | null };

async function load(id: string) {
  if (isDemo) {
    const p = await demoProject(id);
    if (!p) return null;
    return {
      project: { ...p, cities: DEMO_CITIES.find((c) => c.id === p.city_id) ?? null },
      photos: demoPhotos(p) as PhotoWithUrl[],
    };
  }
  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id, space_type, cities(name, climate)")
    .eq("id", id)
    .maybeSingle();
  if (!project) return null;

  const { data } = await supabase
    .from("growth_photos")
    .select("id, project_id, photo_path, uploaded_at, comparison_report")
    .eq("project_id", id)
    .order("uploaded_at", { ascending: false });
  const rows = (data ?? []) as GrowthPhoto[];

  // روابط موقّعة مؤقتة (ساعة) لأن الحاوية خاصة
  const urls: Record<string, string> = {};
  if (rows.length) {
    const { data: signed } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(
      rows.map((p) => p.photo_path),
      3600,
    );
    signed?.forEach((s) => {
      if (s.path && s.signedUrl) urls[s.path] = s.signedUrl;
    });
  }
  return { project, photos: rows.map((p) => ({ ...p, url: urls[p.photo_path] ?? null })) as PhotoWithUrl[] };
}

export const metadata = { title: "المتابعة | غرس" };
export const dynamic = "force-dynamic";

export default async function GrowthPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const loaded = await load(id);
  if (!loaded) notFound();
  const { project, photos } = loaded;

  const city = one(project.cities as unknown as { name: string; climate: Climate } | null);
  const { days, stale } = staleness(photos[0]?.uploaded_at);

  return (
    <div className="page">
      <PageTitle
        eyebrow="راصد النمو"
        image={IMAGE_CREDITS.balcony.src}
        crumbs={[{ label: "مشاريعي", href: "/projects" }, { label: "المتابعة" }]}
        title={`راصد النمو: ${projectTitle(project.space_type as SpaceType, city?.name)}`}
        subtitle="ارفع صورة جديدة كل فترة، وسيقارنها المساعد الذكي بالصورة السابقة لمتابعة نمو نباتاتك."
      />
      <ProjectNav id={id} active="growth" />
      <GrowthClient projectId={id} photos={photos} staleDays={stale ? days : null} />
    </div>
  );
}
