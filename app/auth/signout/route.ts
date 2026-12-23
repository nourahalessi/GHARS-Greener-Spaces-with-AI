/**
 * مسار تسجيل الخروج (/auth/signout).
 * دوره في المنصة: البنية العامة لإدارة الجلسة.
 * الفكرة: يستقبل طلب POST من زر الترويسة، وينهي جلسة Supabase، ثم يعيد التوجيه إلى الرئيسية (303).
 * مرتبطة بـ: components/Header.tsx (زر الخروج)، و lib/supabase/server.ts.
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
