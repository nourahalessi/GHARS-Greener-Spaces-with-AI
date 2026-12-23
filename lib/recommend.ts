/**
 * منطق المستشار الزراعي (الوظيفة الثانية): تصفية النباتات، وترتيبها بـ Gemini، والترتيب البديل بالقواعد.
 * دوره في المنصة: يستخدمه /api/recommend، وتستخدم دالة توحيد النبات منه /api/plants.
 * الفكرة: يصفّي النباتات حسب المناخ ونوع المساحة وتوافق الماء وساعات الشمس (ويوسّع نطاق الشمس إن قلّ المرشّحون عن 3)، ثم يرسل المرشّحين
 * فقط إلى Gemini ليختار من 3 إلى 5 ويكتب السبب، ويتجاهل أي نبات خارج المرشّحين.
 * مرتبطة بـ: lib/gemini.ts، و app/api/recommend/route.ts.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CLIMATE_LABELS,
  SPACE_LABELS,
  WATER_COMPAT,
  WATER_NEED_LABELS,
  WATERING_LABELS,
  type Climate,
  type SpaceType,
  type Watering,
} from "./constants";
import { generateJson, isNonEmptyString } from "./gemini";
import type { Plant, Recommendation } from "./types";

export interface Criteria {
  climate: Climate;
  cityName: string;
  spaceType: SpaceType;
  sunHours: number;
  watering: Watering;
  area: number;
}

/**
 * الخطوة 1: تصفية في قاعدة البيانات (المناخ + نوع المساحة + الاحتياج المائي)،
 * ثم تصفية ساعات الشمس. إن قلّ العدد عن 3 نوسّع هامش الشمس ±2 ساعة.
 */
export async function getCandidates(supabase: SupabaseClient, c: Criteria): Promise<Plant[]> {
  const { data, error } = await supabase
    .from("plants")
    .select("*")
    .contains("climates", [c.climate])
    .contains("space_types", [c.spaceType])
    .in("water_need", WATER_COMPAT[c.watering]);
  if (error) throw error;
  return filterBySun((data ?? []).map(normalizePlant), c.sunHours);
}

/** نفس التصفية على قائمة في الذاكرة (يستخدمها وضع العرض) */
export function filterCandidates(all: Plant[], c: Criteria): Plant[] {
  const water = WATER_COMPAT[c.watering];
  const base = all.filter(
    (p) =>
      p.climates.includes(c.climate) && p.space_types.includes(c.spaceType) && water.includes(p.water_need),
  );
  return filterBySun(base, c.sunHours);
}

function filterBySun(plants: Plant[], sunHours: number): Plant[] {
  const c = { sunHours };
  const strict = plants.filter((p) => p.sun_min <= c.sunHours && c.sunHours <= p.sun_max);
  if (strict.length >= 3) return strict;
  return plants.filter((p) => p.sun_min - 2 <= c.sunHours && c.sunHours <= p.sun_max + 2);
}

export function normalizePlant(p: Record<string, unknown>): Plant {
  return { ...(p as unknown as Plant), sun_min: Number(p.sun_min), sun_max: Number(p.sun_max) };
}

const SCHEMA = {
  type: "OBJECT",
  properties: {
    recommendations: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          plant_id: { type: "INTEGER" },
          reason: { type: "STRING" },
        },
        required: ["plant_id", "reason"],
      },
    },
  },
  required: ["recommendations"],
};

function buildPrompt(c: Criteria, candidates: Plant[]) {
  const list = candidates
    .map(
      (p) =>
        `- id=${p.id} | ${p.name_ar} (${p.scientific_name}) | ماء: ${WATER_NEED_LABELS[p.water_need]} | شمس: ${p.sun_min}-${p.sun_max} ساعة | الحجم: ${p.mature_size} | ${p.care_note}`,
    )
    .join("\n");
  return `أنت مستشار زراعي لمبتدئين. المستخدم يسكن في مدينة الرياض بالمملكة العربية السعودية.
النباتات أدناه مأخوذة من «دليل النباتات بمنطقة الرياض» (الهيئة العليا لتطوير مدينة الرياض).
المساحة: ${SPACE_LABELS[c.spaceType]} بمساحة ${c.area} م² في ${c.cityName} (مناخ ${CLIMATE_LABELS[c.climate]})،
ساعات الشمس ${c.sunHours} يوميًا، والسقي ${WATERING_LABELS[c.watering]}.

هذه هي القائمة الوحيدة المسموح الاختيار منها:
${list}

اختر من 3 إلى 5 نباتات من هذه القائمة فقط، مرتّبة من الأنسب إلى الأقل، مع مراعاة حجم النبات عند النضج مقارنة بالمساحة.
لا تخترع نباتات ولا تستخدم أي id غير موجود أعلاه.
لكل نبات: plant_id (الرقم كما هو)، وreason: سبب الاختيار في جملة أو جملتين بالعربية موجّهة لصاحب المساحة.
أعد JSON فقط.`;
}

/** يرتّب Gemini المرشّحين؛ ويحذف الخادم أي نبات خارج القائمة المرشّحة */
export async function rankWithGemini(c: Criteria, candidates: Plant[]): Promise<Recommendation[]> {
  const raw = (await generateJson({
    prompt: buildPrompt(c, candidates),
    schema: SCHEMA,
    timeoutMs: 15000,
  })) as { recommendations?: unknown };

  if (!raw || !Array.isArray(raw.recommendations)) throw new Error("Invalid recommend JSON");

  const byId = new Map(candidates.map((p) => [p.id, p]));
  const seen = new Set<number>();
  const out: Recommendation[] = [];
  for (const item of raw.recommendations) {
    const id = Number((item as Record<string, unknown>)?.plant_id);
    const reason = (item as Record<string, unknown>)?.reason;
    const plant = byId.get(id);
    if (!plant || seen.has(id) || !isNonEmptyString(reason)) continue; // حذف ما ليس في القائمة
    seen.add(id);
    out.push({ plant, reason: reason.trim().slice(0, 400) });
    if (out.length === 5) break;
  }

  // إن حذفنا عناصر وصار العدد أقل من 3، نكمل من الترتيب بالقواعد
  if (out.length < 3) {
    for (const r of rankWithRules(c, candidates)) {
      if (out.length >= Math.min(3, candidates.length)) break;
      if (!seen.has(r.plant.id)) {
        seen.add(r.plant.id);
        out.push(r);
      }
    }
  }
  if (out.length === 0) throw new Error("No valid recommendations");
  return out;
}

/** ترتيب بديل بقواعد بسيطة */
export function rankWithRules(c: Criteria, candidates: Plant[]): Recommendation[] {
  const waterScore = { low: 2, medium: 1, high: 0 };
  const scored = candidates.map((p) => {
    const mid = (p.sun_min + p.sun_max) / 2;
    const sunFit = p.sun_min <= c.sunHours && c.sunHours <= p.sun_max ? 3 : 1;
    const closeness = 1 - Math.min(Math.abs(c.sunHours - mid), 6) / 6;
    const water = c.watering === "daily" ? 1 : waterScore[p.water_need];
    const isTree = /شجرة|نخلة/.test(p.mature_size);
    const sizeFit = isTree && (c.area < 20 || c.spaceType === "balcony" || c.spaceType === "roof") ? -2 : 0;
    return { p, score: sunFit + closeness + water + sizeFit };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 5).map(({ p }) => ({
    plant: p,
    reason: `يلائم المناخ ${CLIMATE_LABELS[c.climate]} ونوع المساحة (${SPACE_LABELS[c.spaceType]})، ويحتاج ${p.sun_min}–${p.sun_max} ساعات شمس واحتياجه من الماء ${WATER_NEED_LABELS[p.water_need]}، وهو مناسب لسقي ${WATERING_LABELS[c.watering]}.`,
  }));
}
