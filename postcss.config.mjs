/**
 * إعداد PostCSS للمنصة.
 * دوره في المنصة: البنية العامة للتصميم.
 * الفكرة: يفعّل إضافة Tailwind CSS v4، التي تقرأ رموز التصميم والأصناف من app/globals.css.
 * مرتبطة بـ: app/globals.css.
 */
const config = { plugins: { "@tailwindcss/postcss": {} } };

export default config;
