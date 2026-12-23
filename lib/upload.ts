/**
 * رفع الصور من المتصفح إلى Supabase Storage، وإرسال طلبات JSON إلى نقاط API.
 * دوره في المنصة: يستخدمه المحلّل البيئي وراصد النمو والمستشار الزراعي في المتصفح.
 * الفكرة: تُرفع الصورة إلى مجلد المستخدم في الحاوية الخاصة باسم عشوائي ويُعاد مسارها،
 * ثم يُرسل المسار إلى الخادم، ويعيد postJson حالة الطلب ونتيجته معًا.
 * مرتبطة بـ: lib/supabase/client.ts، و lib/constants.ts (الحاوية والامتدادات).
 */
"use client";
import { createClient } from "./supabase/client";
import { PHOTO_BUCKET, PHOTO_EXT } from "./constants";
import { DEMO_USER_ID, isDemo } from "./demo";

/**
 * يرفع الصورة مباشرة من المتصفح إلى Supabase Storage داخل مجلد المستخدم.
 * (سياسات التخزين تمنع الرفع خارج مجلد <user_id>/، والحاوية تقيّد النوع والحجم.)
 */
export async function uploadPhoto(file: File): Promise<string> {
  if (isDemo) {
    // وضع العرض: لا رفع فعلي، نحاكي زمن الرفع فقط
    await new Promise((r) => setTimeout(r, 600));
    return `${DEMO_USER_ID}/${crypto.randomUUID()}.${PHOTO_EXT[file.type] ?? "jpg"}`;
  }
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("انتهت الجلسة، سجّل الدخول مجددًا");

  const path = `${user.id}/${crypto.randomUUID()}.${PHOTO_EXT[file.type] ?? "jpg"}`;
  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error("تعذّر رفع الصورة، تحقق من اتصالك وأعد المحاولة");
  return path;
}

/** يرسل JSON ويعيد الاستجابة مع رسالة خطأ ودّية عند فشل الشبكة */
export async function postJson<T>(
  url: string,
  body: unknown,
): Promise<{ ok: boolean; status: number; data: T }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { error: "تعذّر الاتصال بالخادم، تحقق من اتصالك بالإنترنت ثم أعد المحاولة" } as T,
    };
  }
}
