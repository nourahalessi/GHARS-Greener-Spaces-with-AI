/**
 * Middleware المنصة: يشغّل تحديث الجلسة وحماية الصفحات قبل كل طلب صفحة.
 * دوره في المنصة: البنية العامة للمصادقة.
 * الفكرة: يُعطَّل في وضع العرض، ويستثني الملفات الثابتة ونقاط API (التي تتحقق من الجلسة بنفسها).
 * مرتبطة بـ: lib/supabase/middleware.ts، و lib/demo.ts.
 */
import { NextResponse, type NextRequest } from "next/server";
import { isDemo } from "@/lib/demo";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  if (isDemo) return NextResponse.next(); // وضع العرض: لا مصادقة
  return updateSession(request);
}

export const config = {
  // كل المسارات عدا الملفات الثابتة والواجهات البرمجية (التي تتحقق من الجلسة بنفسها)
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
