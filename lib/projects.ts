/**
 * دوال مساعدة للمشاريع: الأيام منذ آخر صورة، وعنوان المشروع، وتنسيق التاريخ، وتوحيد العلاقات المضمّنة.
 * دورها في المنصة: صفحة «مشاريعي» وراصد النمو (تنبيه المتابعة كل 14 يومًا).
 * الفكرة: دوال صغيرة بلا اتصال بقاعدة البيانات، فتُختبر وتُستخدم على الخادم والمتصفح.
 * مرتبطة بـ: app/projects/page.tsx، و lib/constants.ts (STALE_DAYS).
 */
import { STALE_DAYS, SPACE_LABELS, type SpaceType } from "./constants";

export const DAY_MS = 86_400_000;

/** عدد الأيام منذ آخر صورة، و هل تجاوزت حد التنبيه (14 يومًا) */
export function staleness(lastPhotoAt: string | null | undefined, now = Date.now()) {
  if (!lastPhotoAt) return { days: null as number | null, stale: false };
  const days = Math.floor((now - Date.parse(lastPhotoAt)) / DAY_MS);
  return { days, stale: days >= STALE_DAYS };
}

export function projectTitle(spaceType: SpaceType, cityName?: string | null) {
  return `${SPACE_LABELS[spaceType]}${cityName ? ` — ${cityName}` : ""}`;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("ar", { dateStyle: "medium", timeZone: "Asia/Riyadh" }).format(
    new Date(iso),
  );
}

/** يوحّد شكل العلاقة المضمّنة من Supabase (كائن أو مصفوفة) */
export function one<T>(rel: T | T[] | null | undefined): T | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0] ?? null) : rel;
}
