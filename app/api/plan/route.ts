/**
 * نقطة API لحفظ النباتات المختارة في خطة الغرس (POST /api/plan).
 * دورها في المنصة: تكمل الوظيفة الثانية (المستشار الزراعي).
 * الفكرة: تتحقق من المستخدم وملكية المشروع ومن وجود النباتات المرسلة في قاعدة البيانات،
 * ثم تستبدل نباتات الخطة السابقة بالقائمة الجديدة مع سبب كل نبات.
 * مرتبطة بـ: app/projects/[id]/plan/PlanClient.tsx، و lib/http.ts.
 */
import { NextResponse } from "next/server";
import { jsonError, readJson, requireUser } from "@/lib/http";
import { isUuid, MSG } from "@/lib/validation";
import { DEMO_PLANTS, isDemo } from "@/lib/demo";
import { demoProject, saveDemoPlan } from "@/lib/demo-store";

/**
 * POST /api/plan   body: { projectId, plants: [{ id, reason }] }
 * يحفظ النباتات المختارة في خطة الغرس (يستبدل الخطة السابقة).
 */
export async function POST(request: Request) {
  if (isDemo) return demo(request);
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const { supabase } = auth;

  const body = await readJson(request);
  if (!body || !isUuid(body.projectId)) return jsonError("معرّف المشروع غير صالح");
  if (!Array.isArray(body.plants) || body.plants.length === 0) {
    return jsonError(MSG.plansEmpty, 422, { plants: MSG.plansEmpty });
  }
  if (body.plants.length > 10) return jsonError("الحد الأقصى 10 نباتات في الخطة", 422);

  const items = (body.plants as { id: unknown; reason?: unknown }[])
    .map((p) => ({ id: Number(p?.id), reason: typeof p?.reason === "string" ? p.reason.slice(0, 400) : "" }))
    .filter((p) => Number.isInteger(p.id) && p.id > 0);
  if (items.length === 0) return jsonError(MSG.plansEmpty, 422, { plants: MSG.plansEmpty });

  // المشروع يخص المستخدم (RLS)
  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", body.projectId)
    .maybeSingle();
  if (!project) return jsonError("المشروع غير موجود", 404);

  // النباتات موجودة فعلًا في الجدول
  const ids = [...new Set(items.map((i) => i.id))];
  const { data: existing } = await supabase.from("plants").select("id").in("id", ids);
  const valid = new Set((existing ?? []).map((p) => p.id as number));
  const rows = ids
    .filter((id) => valid.has(id))
    .map((id, idx) => ({
      project_id: project.id,
      plant_id: id,
      reason: items.find((i) => i.id === id)?.reason ?? "",
      rank: idx + 1,
    }));
  if (rows.length === 0) return jsonError("النباتات المختارة غير موجودة في القائمة", 422);

  const del = await supabase.from("project_plants").delete().eq("project_id", project.id);
  if (del.error) return jsonError("تعذّر حفظ الخطة، أعد المحاولة", 500);
  const ins = await supabase.from("project_plants").insert(rows);
  if (ins.error) return jsonError("تعذّر حفظ الخطة، أعد المحاولة", 500);

  return NextResponse.json({
    saved: rows.length,
    message: `تم حفظ خطة الغرس بنجاح (${rows.length} نباتات).`,
  });
}

async function demo(request: Request) {
  const body = await readJson(request);
  if (!body || !isUuid(body.projectId)) return jsonError("معرّف المشروع غير صالح");
  if (!(await demoProject(body.projectId))) return jsonError("المشروع غير موجود", 404);
  if (!Array.isArray(body.plants) || body.plants.length === 0) {
    return jsonError(MSG.plansEmpty, 422, { plants: MSG.plansEmpty });
  }
  const items = (body.plants as { id: unknown; reason?: unknown }[])
    .map((p) => ({ id: Number(p?.id), reason: typeof p?.reason === "string" ? p.reason.slice(0, 400) : "" }))
    .filter((p) => DEMO_PLANTS.some((d) => d.id === p.id));
  if (items.length === 0) return jsonError(MSG.plansEmpty, 422, { plants: MSG.plansEmpty });
  await saveDemoPlan(body.projectId, items);
  return NextResponse.json({
    saved: items.length,
    message: `تم حفظ خطة الغرس بنجاح (${items.length} نباتات).`,
  });
}
