/**
 * نقطة API لتحليل مساحة جديدة وحفظها مشروعًا (POST /api/analyze).
 * دورها في المنصة: خادم الوظيفة الأولى (المحلّل البيئي).
 * الفكرة: تتحقق من المستخدم والحقول ومن أن الصورة ملكه وصالحة، ثم ترسل الصورة والإجابات إلى Gemini،
 * وتنتقل إلى التقييم بالقواعد إن تعذّر الاتصال، ثم تحفظ المشروع وتقييمه وأول صورة متابعة له.
 * مرتبطة بـ: lib/analysis.ts (البرومبت والتحقق والبديل)، و lib/http.ts (المستخدم والصورة).
 */
import { NextResponse } from "next/server";
import { jsonError, loadVerifiedPhoto, readJson, requireUser } from "@/lib/http";
import { isOwnPhotoPath, MSG, validateAnalyzeFields } from "@/lib/validation";
import { analyzeWithGemini, analyzeWithRules, type AnalysisResult } from "@/lib/analysis";
import { blobToInline } from "@/lib/gemini";
import type { Climate, SpaceType, Watering } from "@/lib/constants";
import { DEMO_CITIES, DEMO_USER_ID, isDemo } from "@/lib/demo";
import { DEMO_NEW_ID, saveDemoProject } from "@/lib/demo-store";

export const maxDuration = 30;

/**
 * POST /api/analyze
 * body: { cityId, spaceType, area, sunHours, watering, photoPath }
 * الصورة رُفعت مسبقًا من المتصفح إلى Storage داخل مجلد المستخدم (لتجاوز حد حجم الطلب في Vercel).
 */
export async function POST(request: Request) {
  if (isDemo) return demo(request);
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const { supabase, userId } = auth;

  const body = await readJson(request);
  if (!body) return jsonError("طلب غير صالح");

  // 1) التحقق من الحقول
  const fieldErrors = validateAnalyzeFields({
    cityId: body.cityId,
    spaceType: body.spaceType,
    area: body.area,
    sunHours: body.sunHours,
    watering: body.watering,
  });
  if (!isOwnPhotoPath(body.photoPath, userId)) fieldErrors.photo = MSG.photoRequired;
  if (Object.keys(fieldErrors).length) return jsonError("راجع الحقول المحددة أدناه", 422, fieldErrors);

  const photoPath = body.photoPath as string;

  // 2) المدينة ومناخها
  const { data: city } = await supabase
    .from("cities")
    .select("id, name, climate")
    .eq("id", Number(body.cityId))
    .maybeSingle();
  if (!city) return jsonError("المدينة غير موجودة", 422, { cityId: MSG.city });

  // 3) الصورة: تحقق من النوع والحجم على الخادم
  const photo = await loadVerifiedPhoto(supabase, photoPath);
  if ("error" in photo) return jsonError(photo.error, 422, { photo: photo.error });

  const input = {
    cityName: city.name as string,
    climate: city.climate as Climate,
    spaceType: body.spaceType as SpaceType,
    area: Number(body.area),
    sunHours: Number(body.sunHours),
    watering: body.watering as Watering,
  };

  // 4) Gemini، أو البديل بالقواعد
  let result: AnalysisResult;
  let fallback = false;
  try {
    result = await analyzeWithGemini(input, await blobToInline(photo.blob));
  } catch (e) {
    console.error("[analyze] Gemini failed:", (e as Error).message);
    result = analyzeWithRules(input);
    fallback = true;
  }

  // 5) الحفظ: المشروع + الصورة الأولى كنقطة بداية لراصد النمو
  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      user_id: userId,
      city_id: city.id,
      space_type: input.spaceType,
      area: input.area,
      sun_hours: input.sunHours,
      watering: input.watering,
      rating: result.rating,
      notes: result.notes,
      ai_fallback: fallback,
    })
    .select("id, rating, notes")
    .single();
  if (error || !project) {
    console.error("[analyze] insert failed:", error?.message);
    return jsonError("تعذّر حفظ المشروع، أعد المحاولة", 500);
  }

  await supabase.from("growth_photos").insert({ project_id: project.id, photo_path: photoPath });

  return NextResponse.json({
    project,
    fallback,
    message: fallback
      ? "تعذّر الاتصال بالمساعد الذكي الآن، فاعتمدنا تقييمًا مبدئيًا بقواعد بسيطة من إجاباتك."
      : null,
  });
}

/** وضع العرض: نفس التحقق، وتقييم بالقواعد، وحفظ في كوكي */
async function demo(request: Request) {
  const body = await readJson(request);
  if (!body) return jsonError("طلب غير صالح");
  const fieldErrors = validateAnalyzeFields({
    cityId: body.cityId,
    spaceType: body.spaceType,
    area: body.area,
    sunHours: body.sunHours,
    watering: body.watering,
  });
  if (!isOwnPhotoPath(body.photoPath, DEMO_USER_ID)) fieldErrors.photo = MSG.photoRequired;
  const city = DEMO_CITIES.find((c) => c.id === Number(body.cityId));
  if (!city) fieldErrors.cityId = MSG.city;
  if (Object.keys(fieldErrors).length || !city)
    return jsonError("راجع الحقول المحددة أدناه", 422, fieldErrors);

  const input = {
    cityName: city.name,
    climate: city.climate,
    spaceType: body.spaceType as SpaceType,
    area: Number(body.area),
    sunHours: Number(body.sunHours),
    watering: body.watering as Watering,
  };
  await new Promise((r) => setTimeout(r, 1500)); // محاكاة زمن الذكاء الاصطناعي
  const result = analyzeWithRules(input);
  await saveDemoProject({
    id: DEMO_NEW_ID,
    user_id: DEMO_USER_ID,
    city_id: city.id,
    space_type: input.spaceType,
    area: input.area,
    sun_hours: input.sunHours,
    watering: input.watering,
    rating: result.rating,
    notes: result.notes,
    ai_fallback: true,
    created_at: new Date().toISOString(),
  });
  return NextResponse.json({
    project: { id: DEMO_NEW_ID, ...result },
    fallback: true,
    message: "وضع العرض: هذا تقييم بالقواعد البسيطة. بعد ربط Gemini سيحلّل الذكاء الاصطناعي الصورة نفسها.",
  });
}
