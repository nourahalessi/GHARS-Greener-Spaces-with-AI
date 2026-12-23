/**
 * صفحة 404 لمشروع غير موجود (/projects/[id]/...).
 * دورها في المنصة: تظهر من صفحتي خطة الغرس والمتابعة عند استدعاء notFound().
 * الفكرة: تعرض البطاقة المشتركة بنص «ربما حُذف المشروع أو أن الرابط غير صحيح.» وزر «العودة إلى مشاريعي».
 * مرتبطة بـ: components/NotFoundCard.tsx، و app/not-found.tsx (النسخة العامة).
 */
import NotFoundCard from "@/components/NotFoundCard";

export default function ProjectNotFound() {
  return (
    <NotFoundCard text="ربما حُذف المشروع أو أن الرابط غير صحيح." href="/projects" cta="العودة إلى مشاريعي" />
  );
}
