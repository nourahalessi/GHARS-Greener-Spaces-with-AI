/**
 * أدوات مشتركة لنقاط API: استجابة الخطأ الموحّدة، وقراءة JSON، والتحقق من المستخدم ومن الصور المرفوعة.
 * دورها في المنصة: البنية العامة لخوادم الوظائف الثلاث.
 * الفكرة: كل نقطة API تبدأ بالتحقق من الجلسة، وتقرأ الجسم بأمان، وتتأكد أن الصورة في مجلد المستخدم
 * وأن نوعها وحجمها مسموحان قبل استخدامها.
 * مرتبطة بـ: lib/supabase/server.ts، و lib/validation.ts.
 */
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "./supabase/server";
import type { FieldErrors } from "./validation";
import { ALLOWED_PHOTO_TYPES, MAX_PHOTO_BYTES, PHOTO_BUCKET } from "./constants";
import { MSG } from "./validation";

export function jsonError(message: string, status = 400, fieldErrors?: FieldErrors) {
  return NextResponse.json({ error: message, fieldErrors }, { status });
}

/** يعيد عميل Supabase والمستخدم الحالي، أو استجابة 401 */
export async function requireUser(): Promise<
  | { supabase: SupabaseClient; userId: string; response?: undefined }
  | { response: NextResponse; supabase?: undefined; userId?: undefined }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { response: jsonError("يجب تسجيل الدخول أولًا", 401) };
  return { supabase, userId: user.id };
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * ينزّل صورة رفعها المستخدم إلى Storage ويتأكد من نوعها وحجمها على الخادم.
 * (التحقق في المتصفح وحده لا يكفي؛ وحاوية التخزين مقيّدة أيضًا بالنوع والحجم.)
 */
export async function loadVerifiedPhoto(
  supabase: SupabaseClient,
  path: string,
): Promise<{ blob: Blob } | { error: string }> {
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).download(path);
  if (error || !data) return { error: "تعذّر العثور على الصورة المرفوعة، أعد رفعها" };
  if (!ALLOWED_PHOTO_TYPES.includes(data.type as never)) {
    await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    return { error: MSG.photoType };
  }
  if (data.size > MAX_PHOTO_BYTES) {
    await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    return { error: MSG.photoSize };
  }
  return { blob: data };
}
