/**
 * صفحة 404 العامة: تظهر لأي رابط غير موجود في المنصة.
 * دورها في المنصة: جزء من البنية العامة، وتعيد المستخدم إلى الرئيسية.
 * الفكرة: تعرض البطاقة المشتركة بنص «الرابط الذي تبحث عنه غير موجود أو تم تغييره.» وزر «العودة للرئيسية».
 * مرتبطة بـ: components/NotFoundCard.tsx (تصميم البطاقة)، و app/projects/[id]/not-found.tsx (نسخة المشاريع).
 */
import NotFoundCard from "@/components/NotFoundCard";

export default function NotFound() {
  return <NotFoundCard text="الرابط الذي تبحث عنه غير موجود أو تم تغييره." href="/" cta="العودة للرئيسية" />;
}
