/**
 * تحديث جلسة Supabase في كل طلب، وحماية الصفحات الخاصة.
 * دوره في المنصة: البنية العامة؛ يحمي «مشاريعي» والمحلّل البيئي من الزوار غير المسجّلين.
 * الفكرة: يجدّد الجلسة في الكوكيز، ويحوّل غير المسجّل من /projects و /analyze إلى /auth مع مسار العودة،
 * ويحوّل المسجّل من /auth إلى «مشاريعي».
 * مرتبطة بـ: middleware.ts، و app/auth/AuthForm.tsx.
 */
import { createServerClient, type CookieOptions } from "@supabase/ssr";

type CookieToSet = { name: string; value: string; options: CookieOptions };
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/projects", "/analyze"];

/** يحدّث جلسة Supabase في كل طلب، ويحوّل غير المسجّلين بعيدًا عن الصفحات المحمية */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  if (!user && PROTECTED.some((p) => path === p || path.startsWith(p + "/"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth";
    url.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }

  if (user && path === "/auth") {
    const url = request.nextUrl.clone();
    url.pathname = "/projects";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
