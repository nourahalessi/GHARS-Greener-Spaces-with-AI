/**
 * قراءة عدد النباتات الفعلي في قاعدة البيانات.
 * دوره في المنصة: يعرض الرقم في الصفحة الرئيسية (بطاقة الأرقام وقسم «لماذا غرس؟»).
 * الفكرة: استعلام عدّ بالمفتاح العام بلا جلسة (فلا تصبح الصفحة ديناميكية)، والرجوع إلى عدد بيانات
 * وضع العرض عند غياب المفاتيح أو أي خطأ.
 * مرتبطة بـ: app/page.tsx، و lib/demo-seed.ts.
 */
import { createClient } from "@supabase/supabase-js";
import { isDemo } from "./demo";
import { DEMO_PLANTS } from "./demo-seed";

/**
 * عدد النباتات الفعلي في قاعدة البيانات (للعرض في الصفحة الرئيسية).
 * يستخدم المفتاح العام بلا جلسة (جدول plants مقروء للجميع وفق RLS)، فلا يجعل الصفحة ديناميكية.
 * عند وضع العرض أو أي خطأ يرجع إلى عدد بيانات seed المحلية.
 */
export async function getPlantCount(): Promise<number> {
  if (isDemo) return DEMO_PLANTS.length;
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { count, error } = await supabase.from("plants").select("id", { count: "exact", head: true });
    if (error || !count) return DEMO_PLANTS.length;
    return count;
  } catch {
    return DEMO_PLANTS.length;
  }
}
