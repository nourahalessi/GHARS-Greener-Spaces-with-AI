/**
 * الواجهة البرمجية العامة GET /api/plants: قائمة نباتات الرياض بصيغة JSON.
 * دورها في المنصة: بيانات مفتوحة للمستشار الزراعي، تُقرأ دون تسجيل دخول (تسمح بها سياسة RLS على plants).
 * الفكرة: تصفية اختيارية يمكن الجمع بينها، مثل /api/plants?space=roof&water=low:
 *   ?space=   نوع المساحة: roof | yard | balcony | school_garden
 *   ?water=   الاحتياج من الماء: low | medium | high
 *   ?climate= المناخ (باقٍ للتوافق مع الإصدارات السابقة)
 * مرتبطة بـ: lib/recommend.ts (توحيد بيانات النبات)، و lib/demo.ts (النباتات في وضع العرض).
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  CLIMATES,
  SPACE_TYPES,
  WATER_NEEDS,
  type Climate,
  type SpaceType,
  type WaterNeed,
} from "@/lib/constants";
import { normalizePlant } from "@/lib/recommend";
import { DEMO_PLANTS, isDemo } from "@/lib/demo";
import type { Plant } from "@/lib/types";

/** مصدر بيانات النباتات، يُعاد مع كل استجابة */
const SOURCE = "دليل النباتات بمنطقة الرياض — الهيئة العليا لتطوير مدينة الرياض (1435هـ)";

/** المعاملات المقبولة: لكل معامل قيمه المسموحة واسمه العربي في رسالة الخطأ */
const PARAMS = {
  space: { allowed: SPACE_TYPES as readonly string[], label: "نوع المساحة" },
  water: { allowed: WATER_NEEDS as readonly string[], label: "الاحتياج من الماء" },
  climate: { allowed: CLIMATES as readonly string[], label: "المناخ" },
} as const;

interface Filters {
  space?: SpaceType;
  water?: WaterNeed;
  climate?: Climate;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;

  // 1) قراءة المعاملات والتحقق منها: أي قيمة غير مسموحة تعيد 400 برسالة عربية بالقيم المسموحة
  const filters: Filters = {};
  for (const [key, { allowed, label }] of Object.entries(PARAMS)) {
    const value = params.get(key);
    if (value === null) continue; // المعامل غير مستخدم
    if (!allowed.includes(value)) {
      return NextResponse.json(
        { error: `قيمة ${label} غير صحيحة. القيم المسموحة: ${allowed.join("، ")}` },
        { status: 400 },
      );
    }
    (filters as Record<string, string>)[key] = value;
  }

  // 2) وضع العرض (دون Supabase): نطبّق التصفية نفسها على القائمة المحفوظة في الكود
  if (isDemo) {
    const plants = DEMO_PLANTS.filter(
      (p) =>
        (!filters.space || p.space_types.includes(filters.space)) &&
        (!filters.water || p.water_need === filters.water) &&
        (!filters.climate || p.climates.includes(filters.climate)),
    );
    return respond(filters, plants);
  }

  // 3) جلب النباتات من Supabase مع إضافة شرط لكل معامل مستخدم
  const supabase = await createClient();
  let query = supabase.from("plants").select("*").order("id");
  if (filters.space) query = query.contains("space_types", [filters.space]); // المصفوفة تحتوي نوع المساحة
  if (filters.water) query = query.eq("water_need", filters.water);
  if (filters.climate) query = query.contains("climates", [filters.climate]);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "تعذّر جلب النباتات" }, { status: 500 });

  // 4) توحيد الأنواع (ساعات الشمس أرقام) ثم إرسال الاستجابة مع تخزين مؤقت قصير
  return respond(filters, (data ?? []).map(normalizePlant), {
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
  });
}

/** شكل الاستجابة الموحّد: العدد، والمعاملات المستخدمة، والمصدر، والنباتات بكل حقولها (ومنها source_page) */
function respond(filters: Filters, plants: Plant[], headers?: HeadersInit) {
  return NextResponse.json({ count: plants.length, filters, source: SOURCE, plants }, { headers });
}
