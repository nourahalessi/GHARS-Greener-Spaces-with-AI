/**
 * نقطة API لمقارنة نمو النباتات (راصد النمو).
 * تستقبل معرّف المشروع، وتجلب أحدث صورتين من التخزين، وترسلهما إلى Gemini مع أسماء نباتات الخطة.
 * تتحقق من الرد (وصف التغيّر وحالة النباتات وثلاث نصائح بالضبط)، ثم تحفظ التقرير على الصورة الأحدث.
 * مرتبطة بـ: lib/growth.ts (البرومبت والتحقق)، و lib/gemini.ts (الاتصال بـ Gemini).
 */
import { NextResponse } from "next/server";
import { jsonError, readJson, requireUser } from "@/lib/http";
import { isUuid, MSG } from "@/lib/validation";
import { compareWithGemini } from "@/lib/growth";
import { blobToInline } from "@/lib/gemini";
import { PHOTO_BUCKET } from "@/lib/constants";
import type { ComparisonReport } from "@/lib/types";
import { DEMO_COMPARISON, isDemo } from "@/lib/demo";
import { demoPhotos, demoProject } from "@/lib/demo-store";

export const maxDuration = 30;

/**
 * POST /api/compare   body: { projectId }
 * يقارن Gemini بين أحدث صورتين ويحفظ التقرير على الصورة الأحدث.
 */
export async function POST(request: Request) {
  if (isDemo) {
    const body = await readJson(request);
    if (!body || !isUuid(body.projectId)) return jsonError("معرّف المشروع غير صالح");
    const project = await demoProject(body.projectId);
    if (!project) return jsonError("المشروع غير موجود", 404);
    // عدد الصور يرسله المتصفح في وضع العرض لأن الصور المرفوعة لا تُحفظ
    const count = Math.max(demoPhotos(project).length, Number(body.photoCount) || 0);
    if (count < 2) return jsonError(MSG.compareNeedsTwo, 422);
    await new Promise((r) => setTimeout(r, 1500));
    const report: ComparisonReport = {
      ...DEMO_COMPARISON,
      compared_with: "demo",
      generated_at: new Date().toISOString(),
    };
    return NextResponse.json({ photoId: "demo", report, demo: true });
  }
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const { supabase } = auth;

  const body = await readJson(request);
  if (!body || !isUuid(body.projectId)) return jsonError("معرّف المشروع غير صالح");

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", body.projectId)
    .maybeSingle();
  if (!project) return jsonError("المشروع غير موجود", 404);

  const { data: photos } = await supabase
    .from("growth_photos")
    .select("id, photo_path, uploaded_at")
    .eq("project_id", project.id)
    .order("uploaded_at", { ascending: false })
    .limit(2);

  if (!photos || photos.length < 2) return jsonError(MSG.compareNeedsTwo, 422);

  const [newer, older] = photos;
  const [a, b] = await Promise.all([
    supabase.storage.from(PHOTO_BUCKET).download(older.photo_path),
    supabase.storage.from(PHOTO_BUCKET).download(newer.photo_path),
  ]);
  if (!a.data || !b.data) return jsonError("تعذّر تحميل الصور من التخزين", 500);

  const { data: planRows } = await supabase
    .from("project_plants")
    .select("plants(name_ar)")
    .eq("project_id", project.id);
  const plantNames = (planRows ?? [])
    .map((r) => {
      const p = r.plants as unknown as { name_ar: string } | { name_ar: string }[] | null;
      return Array.isArray(p) ? p[0]?.name_ar : p?.name_ar;
    })
    .filter((n): n is string => !!n);

  try {
    const result = await compareWithGemini({
      older: await blobToInline(a.data),
      newer: await blobToInline(b.data),
      olderDate: older.uploaded_at,
      newerDate: newer.uploaded_at,
      plantNames,
    });
    const report: ComparisonReport = {
      ...result,
      compared_with: older.id,
      generated_at: new Date().toISOString(),
    };
    const { error } = await supabase
      .from("growth_photos")
      .update({ comparison_report: report })
      .eq("id", newer.id);
    if (error) return jsonError("تعذّر حفظ التقرير", 500);
    return NextResponse.json({ photoId: newer.id, report });
  } catch (e) {
    console.error("[compare] Gemini failed:", (e as Error).message);
    return jsonError(
      "تعذّر إعداد تقرير المقارنة الآن بسبب مشكلة في الاتصال بالمساعد الذكي. صورتك محفوظة، ويمكنك طلب المقارنة لاحقًا.",
      503,
    );
  }
}
