/**
 * وضع العرض (Demo Mode): يعمل تلقائيًا عند غياب مفاتيح Supabase.
 * دوره في المنصة: يتيح فتح المنصة كاملة بأدواتها الثلاث ببيانات تجريبية، ويُستخدم في الاختبارات.
 * الفكرة: مشاريع وخطط وصور وتقرير مقارنة ثابتة، ومستخدم تجريبي ثابت؛ وعند إضافة المفاتيح
 * تعمل المنصة بالبيانات الحقيقية دون أي تعديل.
 * مرتبطة بـ: lib/demo-seed.ts (المدن والنباتات)، و lib/demo-store.ts (ما يُضاف أثناء العرض).
 */
import type { ComparisonReport, GrowthPhoto, Plant, Project } from "./types";
import { DEMO_CITIES, DEMO_PLANTS } from "./demo-seed";

export { DEMO_CITIES, DEMO_PLANTS };

export const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000000";
export const DEMO_IDS = {
  riyadhRoof: "11111111-1111-4111-8111-111111111111",
  riyadhSchool: "22222222-2222-4222-8222-222222222222",
  riyadhBalcony: "33333333-3333-4333-8333-333333333333",
} as const;

const cityId = (name: string) => DEMO_CITIES.find((c) => c.name === name)!.id;
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
const plant = (name: string): Plant => {
  const found = DEMO_PLANTS.find((p) => p.name_ar.startsWith(name));
  if (!found) throw new Error(`demo: plant not found: ${name}`);
  return found;
};

export const DEMO_PROJECTS: Project[] = [
  {
    id: DEMO_IDS.riyadhRoof,
    user_id: DEMO_USER_ID,
    city_id: cityId("الرياض"),
    space_type: "roof",
    area: 25,
    sun_hours: 8,
    watering: "weekly",
    rating: "good",
    notes: [
      "السطح مكشوف للشمس معظم النهار، وهذا مناسب للنباتات المحبة للشمس كالجهنمية وإكليل الجبل.",
      "ضع الأحواض قرب الجدار الجنوبي لتخفيف أثر الرياح، واستخدم أحواضًا بعمق 40 سم على الأقل.",
      "غطِّ سطح التربة بالحصى أو النشارة لتقليل التبخّر لأن السقي أسبوعي.",
      "تأكد من سلامة العزل المائي للسطح قبل وضع الأحواض الكبيرة.",
    ],
    ai_fallback: false,
    created_at: daysAgo(30),
  },
  {
    id: DEMO_IDS.riyadhSchool,
    user_id: DEMO_USER_ID,
    city_id: cityId("الرياض"),
    space_type: "school_garden",
    area: 120,
    sun_hours: 6,
    watering: "daily",
    rating: "medium",
    notes: [
      "التربة الظاهرة في الصورة رملية فقيرة؛ أضف سمادًا عضويًا وقلّبها قبل الزراعة.",
      "خصص ركنًا للأعشاب العطرية والزهور الموسمية ليشارك الطلاب في العناية بها يوميًا.",
      "ازرع النباتات المحلية المتحمّلة للجفاف في الأطراف لتقليل استهلاك الماء.",
      "الممرات غير واضحة؛ حدّدها بالحجارة لحماية النباتات من الدوس.",
    ],
    ai_fallback: false,
    created_at: daysAgo(20),
  },
  {
    id: DEMO_IDS.riyadhBalcony,
    user_id: DEMO_USER_ID,
    city_id: cityId("الرياض"),
    space_type: "balcony",
    area: 6,
    sun_hours: 3,
    watering: "limited",
    rating: "needs_improvement",
    notes: [
      "الشرفة ظليلة معظم اليوم؛ اختر نباتات تتحمّل الظل الجزئي وقلة السقي.",
      "هواء الرياض الجاف يجفف الأصص بسرعة؛ استخدم أصصًا كبيرة وغطِّ التربة بالحصى.",
      "استفد من الجدار بأصص معلّقة لأن المساحة صغيرة.",
    ],
    ai_fallback: true,
    created_at: daysAgo(45),
  },
];

export const DEMO_PLANS: Record<string, { plant: Plant; reason: string }[]> = {
  [DEMO_IDS.riyadhRoof]: [
    {
      plant: plant("الجهنمية"),
      reason:
        "تزهر بغزارة تحت شمس الرياض القوية وتتحمّل الرياح، وتكفيها رية أسبوعية عميقة بعد التأسيس، ويمكن تقليمها لتناسب السطح.",
    },
    {
      plant: plant("حصا البان"),
      reason: "عطري يحب المواقع المشمسة ويتحمّل الجفاف، يناسب الأحواض المتوسطة ويمكن استخدامه في الطبخ.",
    },
    { plant: plant("الصبار"), reason: "أسهل نبات للمبتدئين، يتحمّل الحر ونسيان السقي ولا يحتاج عناية تُذكر." },
  ],
  [DEMO_IDS.riyadhSchool]: [
    {
      plant: plant("العرفج"),
      reason: "شجيرة محلية من بيئة الرياض، تعرّف الطلاب بالنباتات الوطنية وتعيش بري قليل.",
    },
    { plant: plant("الريحان"), reason: "سريع النمو يرى الطلاب تغيّره أسبوعيًا، والسقي اليومي متوفر." },
    { plant: plant("الرمان"), reason: "شجرة مثمرة مناسبة لمساحة 120 م²، تعلّم الطلاب دورة الإزهار والإثمار." },
    { plant: plant("الزنيا"), reason: "أزهار ملوّنة سريعة النمو تُزرع في الشتاء، وتضيف بهجة لحديقة المدرسة." },
  ],
  [DEMO_IDS.riyadhBalcony]: [
    {
      plant: plant("نبات الألماسة"),
      reason: "عصاري مزهر يكفيه سقي قليل، ويفضّل البعد عن شمس الظهيرة فيناسب الشرفة الظليلة.",
    },
  ],
};

const svg = (name: string) => `/demo/${name}.svg`;

export const DEMO_PHOTOS: Record<string, (GrowthPhoto & { url: string })[]> = {
  [DEMO_IDS.riyadhRoof]: [
    {
      id: "p3",
      project_id: DEMO_IDS.riyadhRoof,
      photo_path: "demo/3",
      url: svg("stage-3"),
      uploaded_at: daysAgo(3),
      comparison_report: {
        change:
          "زاد ارتفاع الجهنمية بشكل واضح وبدأت أولى الأزهار الوردية بالظهور، كما صار إكليل الجبل أكثر كثافة.",
        plant_status: "حالة النباتات جيدة، والأوراق خضراء دون اصفرار ظاهر.",
        tips: [
          "ثبّت دعامة للجهنمية لتوجيه نموها.",
          "قلّم أطراف إكليل الجبل ليبقى كثيفًا.",
          "زِد السقي قليلًا مع ارتفاع الحرارة.",
        ],
        compared_with: "p2",
        generated_at: daysAgo(3),
      } satisfies ComparisonReport,
    },
    {
      id: "p2",
      project_id: DEMO_IDS.riyadhRoof,
      photo_path: "demo/2",
      url: svg("stage-2"),
      uploaded_at: daysAgo(16),
      comparison_report: {
        change: "ظهرت الأحواض مزروعة بالشتلات الثلاث، وبدأت أوراق جديدة بالنمو.",
        plant_status: "الشتلات في مرحلة التأسيس، ويبدو بعض الذبول الخفيف في الصبار بسبب نقل الأصيص.",
        tips: [
          "اسقِ الشتلات الجديدة مرتين أسبوعيًا خلال أول شهر.",
          "ظلّل الشتلات وقت الظهيرة في الأسابيع الأولى.",
          "لا تسقِ الصبار حتى تجف تربته تمامًا.",
        ],
        compared_with: "p1",
        generated_at: daysAgo(16),
      },
    },
    {
      id: "p1",
      project_id: DEMO_IDS.riyadhRoof,
      photo_path: "demo/1",
      url: svg("stage-1"),
      uploaded_at: daysAgo(30),
      comparison_report: null,
    },
  ],
  [DEMO_IDS.riyadhSchool]: [
    {
      id: "s1",
      project_id: DEMO_IDS.riyadhSchool,
      photo_path: "demo/1",
      url: svg("stage-1"),
      uploaded_at: daysAgo(20),
      comparison_report: null,
    },
  ],
  [DEMO_IDS.riyadhBalcony]: [
    {
      id: "b1",
      project_id: DEMO_IDS.riyadhBalcony,
      photo_path: "demo/1",
      url: svg("stage-1"),
      uploaded_at: daysAgo(45),
      comparison_report: null,
    },
  ],
};

export const DEMO_COMPARISON: Omit<ComparisonReport, "compared_with" | "generated_at"> = {
  change: "(عرض تجريبي) يظهر نمو ملحوظ في كثافة الأوراق، وتغطي النباتات مساحة أكبر من الأحواض.",
  plant_status: "(عرض تجريبي) النباتات بحالة جيدة دون علامات ذبول.",
  tips: [
    "حافظ على مواعيد السقي نفسها.",
    "أزل الأوراق اليابسة أولًا بأول.",
    "صوّر من الزاوية نفسها في المرة القادمة.",
  ],
};

export const DEMO_NOTICE =
  "أنت في وضع العرض: البيانات تجريبية ولا يُحفظ شيء. أضف مفاتيح Supabase وGemini في ‎.env.local لتشغيل المنصة فعليًا.";
