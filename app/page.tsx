/**
 * الصفحة الرئيسية (/): التعريف بالمنصة وأدواتها الثلاث وأنواع المساحات التي تخدمها.
 * دورها في المنصة: نقطة البداية التي تقود إلى المحلّل البيئي (/analyze) وإلى «مشاريعي».
 * الفكرة: مكوّن خادم يقرأ عدد النباتات الفعلي من قاعدة البيانات (يُحدَّث كل ساعة)، ثم يعرض البطل والأرقام
 * وقسم «لماذا غرس؟» وشريط الأدوات وبطاقات المساحات، مع حركة ظهور عند التمرير.
 * مرتبطة بـ: lib/plant-count.ts (عدد النباتات)، و lib/image-credits.ts (مسارات الصور).
 */
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Gift,
  Images,
  Leaf,
  Sprout,
  SunMedium,
  TrendingUp,
} from "lucide-react";
import { SPACE_LABELS, SPACE_TYPES, STALE_DAYS, type SpaceType } from "@/lib/constants";
import { getPlantCount } from "@/lib/plant-count";
import { IMAGE_CREDITS } from "@/lib/image-credits";
import Reveal from "@/components/Reveal";

/** يُحدَّث عدد النباتات من قاعدة البيانات كل ساعة على الأكثر */
export const revalidate = 3600;

/** أرقام حقيقية من بيانات المنصة نفسها (لا أرقام مختلقة) */
const getStats = (plantCount: number) => [
  { value: plantCount, label: "نباتًا من دليل الرياض" },
  { value: SPACE_TYPES.length, label: "أنواع من المساحات" },
  { value: 3, label: "أدوات ذكية مترابطة" }, // المحلل البيئي، والمستشار الزراعي، وراصد النمو
  { value: STALE_DAYS, label: "يومًا لتذكير المتابعة" },
];

/** مزايا «لماذا غرس؟»: اثنتان على كل جانب من الصورة */
const getWhy = (plantCount: number) => [
  {
    Icon: BadgeCheck,
    title: "قائمة موثوقة",
    text: `${plantCount} نباتًا من دليل رسمي، ولكل نبات رقم صفحته في الدليل.`,
  },
  {
    Icon: SunMedium,
    title: "مناخ الرياض",
    text: "التحليل والاقتراحات تراعي الحرارة الجافة وقوة الشمس في الرياض.",
  },
  { Icon: Gift, title: "مجانية", text: "للمبتدئين والمدارس، بلا اشتراك: أنشئ حسابًا بالبريد وابدأ مباشرة." },
  {
    Icon: Images,
    title: "متابعة بالصور",
    text: `قارن الصور عبر الزمن، مع تذكير بعد ${STALE_DAYS} يومًا دون صورة جديدة.`,
  },
];

const TOOLS = [
  {
    Icon: Camera,
    tag: "الخطوة الأولى",
    title: "المحلّل البيئي",
    text: "ارفع صورة مساحتك وأجب عن أربعة أسئلة، لتحصل على تقييم واضح وملاحظات عملية.",
    href: "/analyze",
    cta: "حلّل مساحتك",
  },
  {
    Icon: Sprout,
    tag: "بعد التحليل",
    title: "المستشار الزراعي",
    text: "يقترح لك من 3 إلى 5 نباتات ملائمة لمناخ الرياض وظروف مساحتك، مع سبب اختيار كل نبات، وتحفظها في خطة الغرس.",
    href: "/analyze",
    cta: "ابدأ من التحليل",
  },
  {
    Icon: TrendingUp,
    tag: "بعد الغرس",
    title: "راصد النمو",
    text: "ارفع صورة جديدة كل فترة، ليقارنها المساعد الذكي بسابقتها ويقدّم لك تقريرًا ونصائح للعناية.",
    href: "/projects",
    cta: "تابع مشاريعك",
  },
];

const SPACE_TEXT: Record<SpaceType, string> = {
  roof: "سطح المنزل مساحة مكشوفة للشمس: نختار له نباتات تتحمّل الحرارة.",
  yard: "فناء المنزل يتسع للشجيرات والأحواض، مع مراعاة الظل وساعات الشمس.",
  balcony: "الشرفة مساحة صغيرة: نقترح نباتات أصص تناسب الضوء المتاح فيها.",
  school_garden: "حديقة المدرسة مساحة تعليمية: نباتات سهلة العناية يتابعها الطلاب.",
};

export default async function HomePage() {
  const plantCount = await getPlantCount();
  const STATS = getStats(plantCount);
  const WHY = getWhy(plantCount);
  return (
    <div>
      {/* ===== 1–2. البطل: صورة بعرض كامل تمتد تحت الترويسة الشفافة (-mt-20 = ارتفاع الترويسة) ===== */}
      <section className="on-dark relative -mt-20 text-white">
        <Image
          src={IMAGE_CREDITS.hero.src}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_40%]"
        />
        <div className="photo-overlay" aria-hidden />
        {/* تدرّج علوي تحت الترويسة الشفافة: يرفع تباين روابطها البيضاء إلى 6:1 حتى فوق أفتح جزء من الصورة */}
        <div
          className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-deep/90 to-transparent"
          aria-hidden
        />
        <div className="container-page relative pb-40 pt-32 sm:pt-36">
          <div className="max-w-2xl animate-rise">
            <p className="eyebrow-dark mb-6">
              <Leaf className="h-4 w-4" aria-hidden />
              للمبتدئين في الزراعة المنزلية والمدرسية
            </p>
            <h1 className="font-display text-display font-black">
              نحو مساحات أكثر <span className="text-sprout">اخضرارًا</span> بالذكاء الاصطناعي
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/90">
              حوّل سطح منزلك أو فناءه أو شرفتك أو حديقة مدرستك إلى مساحة خضراء تنبض بالحياة، بخطوات بسيطة
              ونباتات تلائم مناخ الرياض.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/analyze" className="btn-light ps-6">
                ابدأ تحليل مساحتك
                <span className="btn-dot">
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                </span>
              </Link>
              <Link href="/projects" className="btn-ghost-light">
                استعرض مشاريعي
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* بطاقات زجاجية متداخلة مع الحافة السفلية للبطل */}
      <section aria-label="غرس بالأرقام" className="container-page relative z-10 -mt-24">
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="glass-light flex flex-col-reverse px-4 py-6 text-center">
              <dt className="mt-1 text-sm text-muted">{s.label}</dt>
              <dd className="font-display text-4xl font-black text-forest">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/*
        مسافة موحّدة بين الأقسام: 96px على الشاشات الكبيرة و64px على الجوال (py-16 sm:py-24).
        البطاقات الرقمية ← لماذا غرس (حشوة القسم العلوية) ← شريط الأدوات (حشوته السفلية) ← أي مساحة (حشوته العلوية)
        ← التذييل (حشوة سفلية 16/48 + هامش التذييل 48 = 64/96).
      */}
      {/* ===== 3. لماذا غرس؟ ===== */}
      <section className="section-y">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            {/* كلمة «غرس» صورة الشعار الأصلي (دون فلتر وخلفية) بارتفاع خط العنوان؛ alt="غرس" فيُقرأ العنوان «لماذا غرس؟» */}
            {/* مسافة بين «لماذا» والشعار فقط (ms-2)، وعلامة الاستفهام ملاصقة للشعار */}
            <h2 className="section-title flex items-center justify-center">
              <span>لماذا</span>
              <Image src="/logo.png" alt="غرس" width={120} height={86} className="ms-2 h-[1.3em] w-auto" />
              <span>؟</span>
            </h2>
            <p className="mt-4 text-lg text-muted">
              من صورة مساحتك إلى خطة غرس تناسب الرياض، بخطوات هادئة وواضحة.
            </p>
          </div>
          {/* حركة الظهور: الصورة أولًا، ثم المزايا بفارق 150ms (اليمين من اليمين، واليسار من اليسار) */}
          <Reveal className="mt-12 grid items-center gap-6 lg:grid-cols-[1fr_auto_1fr]">
            <ul className="grid gap-6 sm:grid-cols-2 lg:order-1 lg:grid-cols-1">
              {WHY.slice(0, 2).map((w, i) => (
                <WhyItem key={w.title} {...w} side="right" delay={300 + i * 150} />
              ))}
            </ul>
            <div className="reveal-img arch relative mx-auto h-96 w-72 overflow-hidden border-8 border-white bg-tint shadow-[var(--shadow-lift)] lg:order-2">
              <Image
                src={IMAGE_CREDITS["seedling-hand"].src}
                alt="شتلة خضراء صغيرة في كف يد مع تربتها"
                fill
                sizes="288px"
                className="object-cover"
              />
            </div>
            <ul className="grid gap-6 sm:grid-cols-2 lg:order-3 lg:grid-cols-1">
              {WHY.slice(2).map((w, i) => (
                <WhyItem key={w.title} {...w} side="left" delay={600 + i * 150} />
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ===== 4. شريط الأدوات: صورة شرفة بطبقة داكنة وثلاث بطاقات زجاجية متساوية ===== */}
      <section className="on-dark relative py-16 sm:py-24">
        <Image
          src={IMAGE_CREDITS["balcony-alt"].src}
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-[center_60%]"
        />
        <div className="absolute inset-0 bg-deep/80" aria-hidden />
        <div className="container-page relative grid gap-6 md:grid-cols-3">
          {TOOLS.map(({ Icon, tag, title, text, href, cta }) => (
            <article key={title} className="glass-dark flex flex-col gap-4 p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sprout text-deep">
                  <Icon className="h-6 w-6" aria-hidden />
                </span>
                <span className="rounded-full border border-white/25 px-3 py-1 text-sm text-white/90">
                  {tag}
                </span>
              </div>
              <h2 className="font-display text-h3 font-bold">{title}</h2>
              <p className="text-white/90">{text}</p>
              <Link href={href} className="btn-light mt-auto w-fit ps-6">
                {cta}
                <span className="btn-dot">
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                </span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* ===== 5. أي مساحة عندك؟ ===== */}
      <section className="pb-4 pt-16 sm:pb-12 sm:pt-24">
        <div className="container-page">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="section-title">أي مساحة عندك؟</h2>
            <p className="mt-4 text-lg text-muted">يراعي غرس نوع مساحتك عند التقييم واقتراح النباتات.</p>
          </div>
          {/* البطاقة كلها رابط واحد إلى /analyze (اسمه المقروء: عنوان البطاقة ووصفها) */}
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SPACE_TYPES.map((t) => (
              <li key={t}>
                <Link
                  href="/analyze"
                  className="group flex h-full flex-col overflow-hidden rounded-4xl border border-line/70 bg-white shadow-[var(--shadow-soft)] transition hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
                >
                  <div className="relative h-48 overflow-hidden">
                    <Image
                      src={IMAGE_CREDITS[t].src}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 260px, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <h3 className="flex items-center justify-between gap-2 font-display text-h4 font-bold text-forest">
                      {SPACE_LABELS[t]}
                      <ArrowLeft
                        className="h-5 w-5 text-leaf transition group-hover:-translate-x-1"
                        aria-hidden
                      />
                    </h3>
                    <p className="text-sm leading-7 text-muted">{SPACE_TEXT[t]}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10 text-center">
            <Link href="/analyze" className="btn-primary ps-6">
              حلّل مساحتك
              <span className="btn-dot">
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/** ميزة: تنزلق من جهتها عند الظهور، وعند المرور ترتفع 4px ويظهر ظل ناعم وتكبر أيقونتها قليلًا */
function WhyItem({
  Icon,
  title,
  text,
  side,
  delay,
}: {
  Icon: typeof Leaf;
  title: string;
  text: string;
  side: "right" | "left";
  delay: number;
}) {
  return (
    <li
      className={`${side === "right" ? "reveal-right" : "reveal-left"} group flex gap-4 rounded-3xl p-4 transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[var(--shadow-soft)]`}
      style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties}
    >
      <span className="icon-chip transition duration-300 group-hover:scale-110">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <div>
        <h3 className="font-display text-h4 font-bold text-forest">{title}</h3>
        <p className="mt-1 text-muted">{text}</p>
      </div>
    </li>
  );
}
