/**
 * صفحة المحلّل البيئي (/analyze): بداية مشروع جديد بتحليل صورة المساحة.
 * دورها في المنصة: الوظيفة الأولى (المحلّل البيئي)، والصفحة محمية لا تُفتح إلا بعد الدخول.
 * الفكرة: مكوّن خادم يقرأ مدينة الرياض من قاعدة البيانات (أو من بيانات وضع العرض)، ثم يعرض نموذج التحليل.
 * مرتبطة بـ: app/analyze/AnalyzeForm.tsx (النموذج)، و app/api/analyze/route.ts (التحليل والحفظ).
 */
import { createClient } from "@/lib/supabase/server";
import { IMAGE_CREDITS } from "@/lib/image-credits";
import { Alert, PageTitle } from "@/components/ui";
import AnalyzeForm from "./AnalyzeForm";
import type { City } from "@/lib/types";
import { DEMO_CITIES, isDemo } from "@/lib/demo";

export const metadata = { title: "تحليل مساحة جديدة | غرس" };

/** غرس يخدم الرياض فقط: نقرأ صفّها من جدول cities ونمرّر معرّفها للنموذج تلقائيًا */
const RIYADH = "الرياض";

export default async function AnalyzePage() {
  let city: City | null;
  if (isDemo) {
    city = DEMO_CITIES.find((c) => c.name === RIYADH) ?? null;
  } else {
    const supabase = await createClient();
    city = (await supabase.from("cities").select("*").eq("name", RIYADH).maybeSingle()).data as City | null;
  }

  return (
    <div className="page">
      <div className="mx-auto max-w-4xl">
        <PageTitle
          eyebrow="المحلّل البيئي"
          image={IMAGE_CREDITS.hero.src}
          title="تحليل مساحة جديدة"
          subtitle="ارفع صورة لمساحتك في الرياض، وأجب عن أربعة أسئلة قصيرة."
        />
        {!city ? (
          <Alert tone="error">لم نجد مدينة الرياض في قاعدة البيانات. شغّل ملف seed.sql أولًا.</Alert>
        ) : (
          <AnalyzeForm city={city} />
        )}
      </div>
    </div>
  );
}
