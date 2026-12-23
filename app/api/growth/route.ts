/**
 * نقطة API لتسجيل صورة متابعة جديدة لمشروع (POST /api/growth).
 * دورها في المنصة: الوظيفة الثالثة (راصد النمو).
 * الفكرة: تتحقق من المستخدم وملكية المشروع ومن أن الصورة المرفوعة ملكه وصالحة،
 * ثم تحفظ سجل الصورة وتعيد عدد صور المشروع حتى الآن.
 * مرتبطة بـ: lib/http.ts (التحقق من الصورة)، و app/projects/[id]/growth/GrowthClient.tsx.
 */
import { NextResponse } from "next/server";
import { jsonError, loadVerifiedPhoto, readJson, requireUser } from "@/lib/http";
import { isOwnPhotoPath, isUuid, MSG } from "@/lib/validation";
import { DEMO_USER_ID, isDemo } from "@/lib/demo";
import { demoPhotos, demoProject } from "@/lib/demo-store";

/**
 * POST /api/growth   body: { projectId, photoPath }
 * يسجّل صورة متابعة جديدة (رُفعت مسبقًا إلى Storage من المتصفح).
 */
export async function POST(request: Request) {
  if (isDemo) {
    const body = await readJson(request);
    if (!body || !isUuid(body.projectId)) return jsonError("معرّف المشروع غير صالح");
    const project = await demoProject(body.projectId);
    if (!project) return jsonError("المشروع غير موجود", 404);
    if (!isOwnPhotoPath(body.photoPath, DEMO_USER_ID))
      return jsonError(MSG.photoRequired, 422, { photo: MSG.photoRequired });
    return NextResponse.json({
      photo: { id: "demo", uploaded_at: new Date().toISOString() },
      photoCount: demoPhotos(project).length + 1,
      message: "تم رفع صورة المتابعة بنجاح. (وضع العرض: لن تُحفظ الصورة)",
    });
  }
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const { supabase, userId } = auth;

  const body = await readJson(request);
  if (!body || !isUuid(body.projectId)) return jsonError("معرّف المشروع غير صالح");
  if (!isOwnPhotoPath(body.photoPath, userId)) {
    return jsonError(MSG.photoRequired, 422, { photo: MSG.photoRequired });
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", body.projectId)
    .maybeSingle();
  if (!project) return jsonError("المشروع غير موجود", 404);

  const photo = await loadVerifiedPhoto(supabase, body.photoPath);
  if ("error" in photo) return jsonError(photo.error, 422, { photo: photo.error });

  const { data, error } = await supabase
    .from("growth_photos")
    .insert({ project_id: project.id, photo_path: body.photoPath })
    .select("id, uploaded_at")
    .single();
  if (error) return jsonError("تعذّر حفظ الصورة، أعد المحاولة", 500);

  const { count } = await supabase
    .from("growth_photos")
    .select("id", { count: "exact", head: true })
    .eq("project_id", project.id);

  return NextResponse.json({
    photo: data,
    photoCount: count ?? 1,
    message: "تم رفع صورة المتابعة بنجاح.",
  });
}
