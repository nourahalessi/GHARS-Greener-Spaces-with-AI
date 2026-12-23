/**
 * نقطة API لاقتراح نباتات مناسبة لمشروع (POST /api/recommend).
 * دورها في المنصة: خادم الوظيفة الثانية (المستشار الزراعي).
 * الفكرة: تجلب المشروع ومناخ مدينته، وتصفّي النباتات المرشّحة من قاعدة البيانات حسب المناخ والمساحة والشمس والماء،
 * ثم يرتّبها Gemini ويكتب سبب كل اختيار، ويُحذف أي نبات ليس من المرشّحين، والبديل ترتيب بالقواعد.
 * مرتبطة بـ: lib/recommend.ts (التصفية والترتيب)، و lib/gemini.ts (الاتصال بـ Gemini).
 */
import { NextResponse } from "next/server";
import { jsonError, readJson, requireUser } from "@/lib/http";
import { isUuid } from "@/lib/validation";
import {
  filterCandidates,
  getCandidates,
  rankWithGemini,
  rankWithRules,
  type Criteria,
} from "@/lib/recommend";
import { DEMO_CITIES, DEMO_PLANTS, isDemo } from "@/lib/demo";
import { demoProject } from "@/lib/demo-store";
import type { Recommendation } from "@/lib/types";
import type { Climate, SpaceType, Watering } from "@/lib/constants";

export const maxDuration = 30;

/**
 * POST /api/recommend   body: { projectId }
 * 1) تصفية جدول plants في Supabase حسب المناخ ونوع المساحة والشمس والسقي
 * 2) إرسال المرشّحين فقط إلى Gemini ليرتّبها ويكتب السبب
 * 3) حذف أي نبات يعود من Gemini وليس ضمن المرشّحين
 */
export async function POST(request: Request) {
  if (isDemo) return demo(request);
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const { supabase } = auth;

  const body = await readJson(request);
  if (!body || !isUuid(body.projectId)) return jsonError("معرّف المشروع غير صالح");

  const { data: project } = await supabase
    .from("projects")
    .select("id, space_type, area, sun_hours, watering, cities(name, climate)")
    .eq("id", body.projectId)
    .maybeSingle();
  if (!project) return jsonError("المشروع غير موجود", 404);

  const city = (Array.isArray(project.cities) ? project.cities[0] : project.cities) as {
    name: string;
    climate: Climate;
  } | null;
  if (!city) return jsonError("تعذّر تحديد مناخ المدينة", 500);

  const criteria: Criteria = {
    climate: city.climate,
    cityName: city.name,
    spaceType: project.space_type as SpaceType,
    sunHours: Number(project.sun_hours),
    watering: project.watering as Watering,
    area: Number(project.area),
  };

  let candidates;
  try {
    candidates = await getCandidates(supabase, criteria);
  } catch {
    return jsonError("تعذّر جلب النباتات من قاعدة البيانات", 500);
  }

  if (candidates.length === 0) {
    return NextResponse.json({
      recommendations: [],
      fallback: false,
      message:
        "لم نجد نباتات في قائمتنا تطابق هذه الظروف. جرّب زيادة ساعات الشمس (نقل الأصص لمكان مشمس) أو توفير سقي أكثر انتظامًا.",
    });
  }

  let recommendations: Recommendation[];
  let fallback = false;
  try {
    recommendations = await rankWithGemini(criteria, candidates);
  } catch (e) {
    console.error("[recommend] Gemini failed:", (e as Error).message);
    recommendations = rankWithRules(criteria, candidates);
    fallback = true;
  }

  return NextResponse.json({
    recommendations,
    fallback,
    message: fallback
      ? "تعذّر الاتصال بالمساعد الذكي الآن، فرتّبنا لك النباتات بقواعد بسيطة من قاعدة بياناتنا."
      : recommendations.length < 3
        ? "عدد النباتات الملائمة لظروف مساحتك محدود في قائمتنا."
        : null,
  });
}

/** وضع العرض: التصفية نفسها على قائمة النباتات في الذاكرة، ثم Gemini إن وُجد مفتاحه وإلا القواعد */
async function demo(request: Request) {
  const body = await readJson(request);
  if (!body || !isUuid(body.projectId)) return jsonError("معرّف المشروع غير صالح");
  const project = await demoProject(body.projectId);
  const city = project && DEMO_CITIES.find((c) => c.id === project.city_id);
  if (!project || !city) return jsonError("المشروع غير موجود", 404);
  const criteria: Criteria = {
    climate: city.climate,
    cityName: city.name,
    spaceType: project.space_type,
    sunHours: project.sun_hours,
    watering: project.watering,
    area: project.area,
  };
  const candidates = filterCandidates(DEMO_PLANTS, criteria);
  if (candidates.length === 0) {
    return NextResponse.json({
      recommendations: [],
      fallback: false,
      message: "لم نجد نباتات في قائمتنا تطابق هذه الظروف. جرّب زيادة ساعات الشمس أو توفير سقي أكثر انتظامًا.",
    });
  }
  let recommendations: Recommendation[];
  let viaAi = false;
  try {
    if (!process.env.GEMINI_API_KEY) throw new Error("no key");
    recommendations = await rankWithGemini(criteria, candidates);
    viaAi = true;
  } catch {
    await new Promise((r) => setTimeout(r, 1500)); // محاكاة زمن الذكاء الاصطناعي
    recommendations = rankWithRules(criteria, candidates);
  }
  return NextResponse.json({
    recommendations,
    fallback: !viaAi,
    message: viaAi
      ? null
      : "وضع العرض: النباتات مرتّبة بقواعد بسيطة. بعد ربط Gemini سيرتّبها الذكاء الاصطناعي ويكتب سبب كل اختيار.",
  });
}
