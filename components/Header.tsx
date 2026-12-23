/**
 * الترويسة (مكوّن خادم): تقرأ حالة دخول المستخدم وتحدّد زر «الدخول» أو «تسجيل الخروج».
 * دورها في المنصة: البنية العامة، وتظهر في كل الصفحات.
 * الفكرة: تقرأ المستخدم من جلسة Supabase على الخادم (أو تعدّه داخلًا في وضع العرض)، ثم تمرّر الزر
 * المناسب إلى الغلاف التفاعلي.
 * مرتبطة بـ: components/HeaderShell.tsx (السلوك التفاعلي)، و app/auth/signout/route.ts.
 */
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo";
import HeaderShell from "./HeaderShell";
import { LogIn, LogOut } from "lucide-react";

/**
 * الترويسة: حالة الدخول تُقرأ على الخادم،
 * والسلوك التفاعلي (الشفافية فوق البطل، والقائمة على الجوال) في HeaderShell.
 */
export default async function Header() {
  let user: object | null = null;
  if (isDemo) {
    user = { demo: true };
  } else {
    const supabase = await createClient();
    user = (await supabase.auth.getUser()).data.user;
  }

  // ألوان الزر تتغيّر حين تكون الترويسة شفافة فوق صورة البطل (group-data)
  // بارتفاع روابط القائمة وحشوتها نفسها (min-h-11 = 44px، px-4)، والأيقونة 18px موحّدة
  const ghost =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-field px-4 text-sm font-medium text-forest transition hover:bg-tint group-data-[transparent=true]:border-white/50 group-data-[transparent=true]:text-white group-data-[transparent=true]:hover:bg-white/10";

  const auth =
    isDemo || !user ? (
      <Link href="/auth" className={ghost}>
        <LogIn className="h-[18px] w-[18px]" aria-hidden />
        الدخول
      </Link>
    ) : (
      <form action="/auth/signout" method="post">
        <button type="submit" className={`${ghost} w-full`}>
          <LogOut className="h-[18px] w-[18px]" aria-hidden />
          تسجيل الخروج
        </button>
      </form>
    );

  return <HeaderShell auth={auth} />;
}
