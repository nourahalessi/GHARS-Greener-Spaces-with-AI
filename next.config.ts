/**
 * إعداد Next.js للمنصة.
 * دوره في المنصة: البنية العامة للبناء والتشغيل.
 * الفكرة: يفعّل الوضع الصارم في React، ويجعل مجلد البناء قابلًا للتغيير عبر NEXT_DIST_DIR
 * حتى تُبنى اختبارات e2e في .next-e2e دون التعارض مع خادم التطوير.
 * مرتبطة بـ: scripts/e2e-server.mjs.
 */
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // مجلد البناء قابل للتغيير عبر NEXT_DIST_DIR؛ تستخدمه اختبارات e2e (.next-e2e) حتى لا تتعارض مع خادم التطوير.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
