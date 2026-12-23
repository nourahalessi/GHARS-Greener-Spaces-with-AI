/**
 * عميل Supabase للمتصفح.
 * دوره في المنصة: البنية العامة؛ يُستخدم في رفع الصور وفي الدخول والتسجيل.
 * الفكرة: ينشئ العميل بالمفتاح العام من متغيرات البيئة، وتُدار الجلسة عبر الكوكيز.
 * مرتبطة بـ: lib/upload.ts، و app/auth/AuthForm.tsx.
 */
"use client";
import { createBrowserClient } from "@supabase/ssr";

/** عميل Supabase للمتصفح: يستخدم المفتاح العام فقط (anon) ومحمي بسياسات RLS */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
