/**
 * التخطيط الجذري لكل صفحات المنصة: اللغة والاتجاه، والخطوط، والترويسة، ورابط التخطي، والتذييل.
 * دوره في المنصة: البنية العامة المشتركة بين كل الصفحات والأدوات الثلاث.
 * الفكرة: يحمّل خطّي ثمانية عبر next/font/local، ويعرض شريط وضع العرض عند غياب مفاتيح Supabase،
 * ويضع المحتوى داخل main قابل للتركيز من رابط التخطي، ثم التذييل بروابطه ومصدر البيانات.
 * مرتبطة بـ: components/Header.tsx (الترويسة)، و app/globals.css (الأنماط العامة).
 */
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Image from "next/image";
import Link from "next/link";
import { Camera, Leaf, MapPin } from "lucide-react";
import Header from "@/components/Header";
import { DEMO_NOTICE, isDemo } from "@/lib/demo";
import "./globals.css";

/**
 * خط ثمانية مدمج في البناء عبر next/font/local (كما يشترط ترخيص الخط):
 * لا يُستضاف كملف للتنزيل، ولم تُعدَّل ملفاته أو أسماؤها.
 */
const thmanyahSans = localFont({
  src: [
    { path: "./fonts/thmanyahsans-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/thmanyahsans-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/thmanyahsans-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-thmanyah-sans",
  display: "swap",
});

const thmanyahDisplay = localFont({
  src: [
    { path: "./fonts/thmanyahserifdisplay-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/thmanyahserifdisplay-Black.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-thmanyah-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "غرس | نحو مساحات أكثر اخضرارًا بالذكاء الاصطناعي",
  description:
    "منصة تساعدك على تشجير سطح منزلك أو فنائه أو شرفته أو حديقة مدرستك: تحليل المساحة، واقتراح نباتات ملائمة لمناخ الرياض، ومتابعة النمو بالصور.",
};

const FOOTER_LINKS = [
  { href: "/", label: "الرئيسية" },
  { href: "/projects", label: "مشاريعي" },
  { href: "/analyze", label: "تحليل مساحة جديدة" },
  { href: "/about", label: "عن غرس" },
];

export const viewport: Viewport = { themeColor: "#004632", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // suppressHydrationWarning: تتجاهل فروق السمات التي تضيفها إضافات المتصفح (مثل Grammarly) على html و body
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${thmanyahSans.variable} ${thmanyahDisplay.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col bg-white antialiased" suppressHydrationWarning>
        {/* أول عنصر يصل إليه Tab: يتخطى الترويسة والتنقل مباشرة إلى محتوى الصفحة */}
        <a href="#main" className="skip-link">
          تخطَّ إلى المحتوى
        </a>
        {isDemo && <div className="bg-deep px-4 py-2 text-center text-xs text-sprout/90">{DEMO_NOTICE}</div>}
        <Header />
        {/* كل صفحة تحدد حاويتها: الصفحات الداخلية بـ .page، والرئيسية بأقسام كاملة العرض داخلها .container-page */}
        {/* tabIndex=-1 ليستقبل التركيز من رابط التخطي فيبدأ Tab التالي من المحتوى */}
        <main id="main" tabIndex={-1} className="flex-1 scroll-mt-24">
          {children}
        </main>
        <footer className="forest-light relative mt-12 overflow-hidden rounded-t-[2.5rem] text-white">
          <div className="light-rays pointer-events-none absolute inset-0" aria-hidden />
          {/* كلمة «غرس» الزخرفية: موضوعة بموضع مطلق فلا تضيف ارتفاعًا للتذييل */}
          <p
            className="pointer-events-none absolute -bottom-8 left-4 select-none font-display text-[7rem] font-black leading-none text-white/[0.05] sm:left-8 sm:text-[10rem]"
            aria-hidden
          >
            غرس
          </p>
          <div className="container-page relative grid gap-8 pb-8 pt-12 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              {/* نسخة بيضاء حقيقية (لا فلتر) فتبقى فتحة الغين ظاهرة فوق الخلفية الداكنة */}
              <Image src="/logo-white.png" alt="شعار غرس" width={89} height={64} className="h-14 w-auto" />
              <p className="mt-4 flex items-center gap-2 text-sm text-white/85">
                <Leaf className="h-4 w-4 text-sprout" aria-hidden />
                غرس — نحو مساحات أكثر اخضرارًا بالذكاء الاصطناعي
              </p>
              <p className="mt-2 text-sm text-white/80">منصة مجانية للمبتدئين في الزراعة المستدامة</p>
            </div>
            <nav aria-label="روابط التذييل">
              <h2 className="mb-4 text-xs font-bold tracking-wide text-sprout">تنقّل</h2>
              <ul className="text-sm text-white/80">
                {FOOTER_LINKS.map((l) => (
                  <li key={l.href}>
                    {/* مساحة ضغط بارتفاع 44px */}
                    <Link
                      href={l.href}
                      className="inline-flex min-h-11 items-center transition hover:text-white hover:underline"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div>
              <h2 className="mb-4 text-xs font-bold tracking-wide text-sprout">النطاق والمصدر</h2>
              <p className="flex items-start gap-2 text-sm leading-7 text-white/80">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-sprout" aria-hidden />
                الرياض — مناخ حار جاف
              </p>
              <Link
                href="/credits"
                className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm text-white/85 underline underline-offset-4 transition hover:text-white"
              >
                <Camera className="h-4 w-4 text-sprout" aria-hidden />
                مصادر الصور
              </Link>
            </div>
          </div>
          <div className="container-page relative">
            <p className="border-t border-white/10 py-6 text-center text-sm text-white/85">
              مصدر بيانات النباتات: دليل النباتات بمنطقة الرياض — الهيئة العليا لتطوير مدينة الرياض (1435هـ)
              <span className="mt-2 block text-xs text-white/80">
                © 2026 غرس — فكرة وتصميم وتطوير: نُوره العيسي
              </span>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
