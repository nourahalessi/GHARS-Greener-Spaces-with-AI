/**
 * مسار تأكيد البريد الإلكتروني (/auth/callback) بعد إنشاء الحساب.
 * دوره في المنصة: البنية العامة لتسجيل المستخدمين.
 * الفكرة: يحوّل رمز التأكيد القادم من Supabase إلى جلسة، ثم يوجّه المستخدم إلى الصفحة المطلوبة،
 * أو إلى /auth?error=callback إن كان الرابط غير صالح أو منتهيًا.
 * مرتبطة بـ: lib/supabase/server.ts (عميل الخادم)، و app/auth/AuthForm.tsx (عرض رسالة الخطأ).
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** يستقبل رابط تأكيد البريد من Supabase ويحوّل الرمز إلى جلسة */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/projects";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/projects";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/auth?error=callback", url.origin));
}
