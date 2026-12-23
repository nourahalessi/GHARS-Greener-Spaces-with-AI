/**
 * ذاكرة وضع العرض: كوكي صغير يحفظ آخر مشروع حُلّل وخطط الغرس المحفوظة.
 * دورها في المنصة: يظهر أثر المحلّل البيئي والمستشار الزراعي أثناء العرض دون قاعدة بيانات.
 * الفكرة: يدمج المشروع المحفوظ في الكوكي مع المشاريع التجريبية الثابتة، ويقرأ الخطط منه أو من البيانات الثابتة.
 * مرتبطة بـ: lib/demo.ts، و app/api/analyze/route.ts.
 */
import { cookies } from "next/headers";
import { DEMO_CITIES, DEMO_PHOTOS, DEMO_PLANS, DEMO_PLANTS, DEMO_PROJECTS, DEMO_USER_ID } from "./demo";
import { analyzeWithRules } from "./analysis";
import { rankWithRules } from "./recommend";
import type { GrowthPhoto, Plant, Project } from "./types";

const COOKIE = "ghars_demo";
export const DEMO_NEW_ID = "44444444-4444-4444-8444-444444444444";

// نخزّن أرقامًا ومعرّفات فقط: النص العربي يتضخّم عند ترميزه في الكوكي (حدّه 4KB)
type NewProjectInputs = Pick<
  Project,
  "city_id" | "space_type" | "area" | "sun_hours" | "watering" | "created_at"
>;
interface Store {
  p?: NewProjectInputs;
  plans?: Record<string, number[]>;
}

function rebuildProject(i: NewProjectInputs): Project | null {
  const city = DEMO_CITIES.find((c) => c.id === i.city_id);
  if (!city) return null;
  const r = analyzeWithRules({
    cityName: city.name,
    climate: city.climate,
    spaceType: i.space_type,
    area: i.area,
    sunHours: i.sun_hours,
    watering: i.watering,
  });
  return {
    ...i,
    id: DEMO_NEW_ID,
    user_id: DEMO_USER_ID,
    rating: r.rating,
    notes: r.notes,
    ai_fallback: true,
  };
}

function reasonFor(project: Project | null, plant: Plant): string {
  const predefined = project && DEMO_PLANS[project.id]?.find((r) => r.plant.id === plant.id);
  if (predefined) return predefined.reason;
  const city = project && DEMO_CITIES.find((c) => c.id === project.city_id);
  if (!project || !city) return "";
  return rankWithRules(
    {
      climate: city.climate,
      cityName: city.name,
      spaceType: project.space_type,
      sunHours: project.sun_hours,
      watering: project.watering,
      area: project.area,
    },
    [plant],
  )[0].reason;
}

async function read(): Promise<Store> {
  try {
    const raw = (await cookies()).get(COOKIE)?.value;
    return raw ? (JSON.parse(raw) as Store) : {};
  } catch {
    return {};
  }
}

async function write(s: Store) {
  (await cookies()).set(COOKIE, JSON.stringify(s), { path: "/", maxAge: 60 * 60 * 24 * 7, sameSite: "lax" });
}

export async function demoProjects(): Promise<Project[]> {
  const s = await read();
  const np = s.p ? rebuildProject(s.p) : null;
  return np ? [np, ...DEMO_PROJECTS] : DEMO_PROJECTS;
}

export async function demoProject(id: string): Promise<Project | null> {
  return (await demoProjects()).find((p) => p.id === id) ?? null;
}

export async function saveDemoProject(p: Project) {
  const s = await read();
  s.p = {
    city_id: p.city_id,
    space_type: p.space_type,
    area: p.area,
    sun_hours: p.sun_hours,
    watering: p.watering,
    created_at: p.created_at,
  };
  if (s.plans) delete s.plans[DEMO_NEW_ID];
  await write(s);
}

export async function demoPlan(id: string): Promise<{ plant: Plant; reason: string }[]> {
  const saved = (await read()).plans?.[id];
  if (saved) {
    const project = await demoProject(id);
    return saved
      .map((pid) => DEMO_PLANTS.find((p) => p.id === pid))
      .filter((p): p is Plant => !!p)
      .map((plant) => ({ plant, reason: reasonFor(project, plant) }));
  }
  return DEMO_PLANS[id] ?? [];
}

export async function saveDemoPlan(id: string, items: { id: number; reason: string }[]) {
  const s = await read();
  s.plans = { ...(s.plans ?? {}), [id]: items.map((i) => i.id) };
  await write(s);
}

export function demoPhotos(project: Project): (GrowthPhoto & { url: string })[] {
  return (
    DEMO_PHOTOS[project.id] ?? [
      {
        id: "n1",
        project_id: project.id,
        photo_path: "demo/1",
        url: "/demo/stage-1.svg",
        uploaded_at: project.created_at,
        comparison_report: null,
      },
    ]
  );
}
