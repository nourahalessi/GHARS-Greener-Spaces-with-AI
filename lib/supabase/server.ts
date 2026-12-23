/**
 * عميل Supabase للخادم بجلسة المستخدم المقروءة من الكوكيز.
 * دوره في المنصة: البنية العامة؛ تستخدمه الصفحات ونقاط API للوظائف الثلاث.
 * الفكرة: يربط قراءة الكوكيز وكتابتها بـ next/headers، فتعمل سياسات RLS بهوية المستخدم الحالي.
 * مرتبطة بـ: lib/http.ts، و components/Header.tsx.
 */
import { createServerClient, type CookieOptions } from "@supabase/ssr";

type CookieToSet = { name: string; value: string; options: CookieOptions };
import { cookies } from "next/headers";

/**
 * عميل Supabase للخادم (Server Components و Route Handlers).
 * يعمل بجلسة المستخدم (من الكوكيز) ولذلك تنطبق عليه سياسات RLS دائمًا.
 * لا نستخدم مفتاح service_role في أي مكان من المشروع.
 */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // يُستدعى أحيانًا من Server Component حيث لا يمكن الكتابة؛ middleware يتكفّل بتحديث الجلسة
          }
        },
      },
    },
  );
}
