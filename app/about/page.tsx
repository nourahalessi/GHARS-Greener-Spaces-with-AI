/**
 * صفحة «عن غرس» (/about): الفكرة، وسبب المنصة، وأدواتها الثلاث، ومصدر البيانات، والتقنيات، وصاحبة المشروع.
 * دورها في المنصة: صفحة تعريفية عامة، ترتبط بالمحلّل البيئي وبـ«مشاريعي» عبر زرّيها.
 * الفكرة: صورة خلفية ثابتة تحت طبقة داكنة، وفوقها بطاقات زجاجية شفافة بحركة ظهور عند التمرير،
 * مع «نافذة» تعرض الصورة نفسها واضحة (background-attachment: fixed) كأنها فتحة في الزجاج.
 * مرتبطة بـ: components/Reveal.tsx (حركة الظهور)، و app/globals.css (الصنفان glass-clear و text-halo).
 */
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Code2,
  type LucideIcon,
  Sprout,
  TrendingUp,
  UserRound,
} from "lucide-react";
import Reveal from "@/components/Reveal";
import { IMAGE_CREDITS } from "@/lib/image-credits";

export const metadata = { title: "عن غرس | غرس" };

const BG = IMAGE_CREDITS["balcony-alt"].src;
/** نسخة الصورة المحسّنة نفسها التي يحمّلها next/image بعرض الشاشة، فلا تُنزَّل الصورة مرتين */
const BG_OPTIMIZED = `/_next/image?url=${encodeURIComponent(BG)}&w=1920&q=75`;
/** موضع الصورة: على النبات والسور الحديدي في الشرفة */
const BG_POSITION = "center 70%";

const TOOLS: { Icon: LucideIcon; title: string; text: string }[] = [
  {
    Icon: Camera,
    title: "المحلّل البيئي",
    text: "يقيّم صورة مساحتك وإجاباتك عن أربعة أسئلة، ويعطيك تقييمًا واضحًا (جيد، أو متوسط، أو يحتاج إلى تحسين) مع ملاحظات عملية.",
  },
  {
    Icon: Sprout,
    title: "المستشار الزراعي",
    text: "يقترح من 3 إلى 5 نباتات ملائمة لمساحتك ولمناخ الرياض، مع سبب اختيار كل نبات، وتحفظها في خطة الغرس.",
  },
  {
    Icon: TrendingUp,
    title: "راصد النمو",
    text: "يقارن صورك عبر الزمن، ويقدّم تقريرًا عن تطور نباتاتك مع ثلاث نصائح للعناية، ويذكّرك بالمتابعة كل 14 يومًا.",
  },
];

const TECH = ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "Google Gemini"];

/** أيقونة دائرية زجاجية بجانب عناوين البطاقات */
function GlassIcon({ Icon }: { Icon: LucideIcon }) {
  return (
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/30 bg-white/10">
      <Icon className="h-6 w-6 text-white" aria-hidden />
    </span>
  );
}

export default function AboutPage() {
  return (
    <div className="on-dark text-halo relative isolate -mt-20 pb-4 pt-28 text-white">
      {/* الخلفية الثابتة أثناء التمرير، مع طبقة داكنة. الصورة زخرفية (alt="") */}
      <div className="fixed inset-0 -z-10" aria-hidden>
        <Image
          src={BG}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: BG_POSITION }}
        />
        {/* طبقة 40%: بأقل منها ينزل تباين النص الأبيض فوق الزجاج الشفاف عن 4.5:1 فوق الجدار الفاتح في الصورة */}
        <div className="absolute inset-0 bg-black/40" />
        {/* تدرّج علوي تحت الترويسة الشفافة لتبقى روابطها البيضاء مقروءة */}
        <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-deep/90 to-transparent" />
      </div>

      <div className="container-page space-y-8">
        {/* ===== البطاقة الأولى: العنوان والفكرة والسبب، ونافذة على الصورة ===== */}
        <Reveal>
          <section className="glass-clear reveal-img p-6 sm:p-10 lg:p-12">
            <div className="grid items-center gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
              <div>
                <h1 className="font-display text-display font-black">عن غرس</h1>
                <hr className="my-6 border-white/30" />
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-h4 font-bold">الفكرة</h2>
                    <p className="mt-2 text-lg leading-8">
                      غرس منصة عربية مجانية تساعد المبتدئين في الرياض على تحويل الأسطح والأفنية والشرفات
                      وحدائق المدارس إلى مساحات خضراء، باستخدام الذكاء الاصطناعي ونباتات موثوقة تلائم المناخ
                      الحار الجاف.
                    </p>
                  </div>
                  <div>
                    <h2 className="font-display text-h4 font-bold">لماذا غرس؟</h2>
                    <p className="mt-2 text-lg leading-8">
                      كثير من الناس يرغبون في الزراعة، لكنهم لا يعرفون من أين يبدؤون: أي نبات يناسب مساحتهم؟
                      وكم يحتاج من ماء وشمس؟ وهل ينمو بشكل صحيح؟ غرس يجيب عن هذه الأسئلة بخطوات بسيطة، من صورة
                      واحدة.
                    </p>
                  </div>
                </div>
              </div>
              {/*
                «نافذة» في الزجاج: الصورة نفسها واضحة بلا طبقة ولا تمويه.
                background-attachment: fixed يجعلها مطابقة لموضع الخلفية كأنها فتحة فيها.
                على الجوال تظهر فوق النص (order-first).
              */}
              <div
                className="order-first aspect-square w-full rounded-3xl border border-white/30 bg-cover shadow-[0_20px_50px_-20px_rgb(0_0_0/0.5)] lg:order-none"
                style={{
                  backgroundImage: `url("${BG_OPTIMIZED}")`,
                  backgroundPosition: BG_POSITION,
                  backgroundAttachment: "fixed",
                }}
                aria-hidden
              />
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/analyze"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 py-3 font-bold text-forest transition hover:-translate-y-0.5 hover:bg-sprout"
              >
                حلّل مساحتك
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/projects"
                className="inline-flex min-h-11 items-center rounded-full border border-white/60 px-6 py-3 font-medium text-white transition hover:bg-white/15"
              >
                مشاريعي
              </Link>
              <p className="text-sm">نحو مساحات أكثر اخضرارًا</p>
            </div>
          </section>
        </Reveal>

        {/* ===== ماذا يقدّم غرس؟ ===== */}
        <section aria-labelledby="offer">
          <h2 id="offer" className="mb-6 font-display text-h2 font-bold">
            ماذا يقدّم غرس؟
          </h2>
          <Reveal>
            <ul className="grid gap-6 md:grid-cols-3">
              {TOOLS.map(({ Icon, title, text }, i) => (
                <li
                  key={title}
                  className="glass-clear reveal-img flex flex-col gap-4 p-6"
                  style={{ animationDelay: `${i * 120}ms` }}
                >
                  <GlassIcon Icon={Icon} />
                  <h3 className="font-display text-h4 font-bold">{title}</h3>
                  <p className="leading-7">{text}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        {/* ===== مصدر البيانات والتقنيات ===== */}
        <Reveal className="grid gap-6 md:grid-cols-2">
          <section aria-labelledby="source" className="glass-clear reveal-img p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <GlassIcon Icon={BookOpen} />
              <h2 id="source" className="font-display text-h3 font-bold">
                مصدر البيانات
              </h2>
            </div>
            <p className="mt-4 leading-8">
              تعتمد اقتراحات النباتات على «دليل النباتات بمنطقة الرياض» الصادر عن الهيئة العليا لتطوير مدينة
              الرياض (1435هـ)، ولكل نبات رقم صفحته في الدليل.
            </p>
          </section>
          <section
            aria-labelledby="tech"
            className="glass-clear reveal-img p-6 sm:p-8"
            style={{ animationDelay: "120ms" }}
          >
            <div className="flex items-center gap-4">
              <GlassIcon Icon={Code2} />
              <h2 id="tech" className="font-display text-h3 font-bold">
                التقنيات المستخدمة
              </h2>
            </div>
            <ul className="mt-4 flex flex-wrap gap-2">
              {TECH.map((t) => (
                <li
                  key={t}
                  lang="en"
                  dir="ltr"
                  className="rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-medium"
                >
                  {t}
                </li>
              ))}
            </ul>
          </section>
        </Reveal>

        {/* ===== عن المشروع: بطاقة مميزة في المنتصف ===== */}
        <Reveal className="flex justify-center">
          <section
            aria-labelledby="project"
            className="glass-clear reveal-img w-full max-w-xl p-8 text-center sm:p-10"
          >
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-white/30 bg-white/10">
              <UserRound className="h-8 w-8 text-white" aria-hidden />
            </span>
            <h2 id="project" className="mt-4 font-display text-h3 font-bold">
              عن المشروع
            </h2>
            <p className="mt-4 text-lg">
              فكرة وتصميم وتطوير: <strong className="font-bold">نُوره العيسي</strong>
            </p>
            <p className="mt-2">مشروع ضمن معسكر اترا — 2026</p>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
