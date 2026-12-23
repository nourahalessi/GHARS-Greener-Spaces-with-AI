/**
 * منطق المحلّل البيئي (الوظيفة الأولى): البرومبت المرسل إلى Gemini، والتحقق من رده، والتقييم البديل بالقواعد.
 * دوره في المنصة: يستخدمه /api/analyze لتقييم المساحة (جيد، أو متوسط، أو يحتاج إلى تحسين) مع ملاحظات.
 * الفكرة: يرسل الصورة والإجابات مع مخطط JSON، ويرفض أي رد ناقص أو بقيم غير مسموحة،
 * والبديل يحسب التقييم من ساعات الشمس وتوفر السقي ونوع المساحة.
 * مرتبطة بـ: lib/gemini.ts (الاتصال)، و app/api/analyze/route.ts.
 */
import {
  CLIMATE_LABELS,
  RATINGS,
  SPACE_LABELS,
  WATERING_LABELS,
  type Climate,
  type Rating,
  type SpaceType,
  type Watering,
} from "./constants";
import { cleanStringArray, generateJson, type InlineImage } from "./gemini";

export interface AnalysisInput {
  cityName: string;
  climate: Climate;
  spaceType: SpaceType;
  area: number;
  sunHours: number;
  watering: Watering;
}

export interface AnalysisResult {
  rating: Rating;
  notes: string[];
}

const SCHEMA = {
  type: "OBJECT",
  properties: {
    rating: { type: "STRING", enum: [...RATINGS] },
    notes: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["rating", "notes"],
};

function buildPrompt(i: AnalysisInput) {
  return `أنت خبير تشجير حضري تساعد مبتدئين غير متخصصين.
المستخدم يسكن في مدينة الرياض بالمملكة العربية السعودية، فراعِ في تقييمك مناخها الحار الجاف:
صيف شديد الحرارة، وشمس قوية، وجفاف، ورياح مغبرة.
حلّل صورة المساحة المرفقة مع المعلومات التالية، وقيّم مدى صلاحيتها للتشجير:
- المدينة: ${i.cityName} (المناخ: ${CLIMATE_LABELS[i.climate]})
- نوع المساحة: ${SPACE_LABELS[i.spaceType]}
- المساحة: ${i.area} م²
- ساعات الشمس المباشرة يوميًا: ${i.sunHours}
- توفر السقي: ${WATERING_LABELS[i.watering]}

المطلوب:
1. rating: واحدة فقط من: "good" (جيد)، "medium" (متوسط)، "needs_improvement" (يحتاج إلى تحسين).
2. notes: من 2 إلى 5 ملاحظات عملية قصيرة بالعربية الفصحى المبسّطة، كل ملاحظة جملة أو جملتان،
   تعتمد على ما يظهر في الصورة (التربة، الظل، الأرضية، الأحواض، العزل، الرياح…) وعلى الإجابات.
   ابدأ كل ملاحظة بفعل أمر أو وصف واضح، ولا تقترح أسماء نباتات محددة.
إذا لم تكن الصورة لمساحة خارجية أو كانت غير واضحة، اذكر ذلك في ملاحظة واعتمد على الإجابات.
أعد JSON فقط.`;
}

/** يتحقق من رد Gemini ويعيده بشكل آمن، أو null إن كان غير صالح */
export function parseAnalysis(raw: unknown): AnalysisResult | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (!RATINGS.includes(r.rating as Rating)) return null;
  const notes = cleanStringArray(r.notes, 2, 5);
  if (!notes) return null;
  return { rating: r.rating as Rating, notes: notes.map((n) => n.slice(0, 400)) };
}

export async function analyzeWithGemini(input: AnalysisInput, image: InlineImage): Promise<AnalysisResult> {
  const raw = await generateJson({
    prompt: buildPrompt(input),
    images: [image],
    schema: SCHEMA,
    timeoutMs: 16000,
  });
  const parsed = parseAnalysis(raw);
  if (!parsed) throw new Error("Invalid analysis JSON shape");
  return parsed;
}

/** تقييم بديل بقواعد بسيطة عند تعذّر الاتصال بـ Gemini */
export function analyzeWithRules(i: AnalysisInput): AnalysisResult {
  let score = 0;
  const notes: string[] = [];

  if (i.sunHours >= 6) {
    score += 2;
    notes.push(`ساعات الشمس (${i.sunHours}) كافية لمعظم النباتات المزهرة والمثمرة.`);
  } else if (i.sunHours >= 3) {
    score += 1;
    notes.push("الشمس جزئية؛ اختر نباتات تتحمّل الظل الجزئي كالأعشاب الورقية وجلد النمر.");
  } else {
    notes.push("الشمس قليلة جدًا؛ اقتصر على نباتات تتحمّل الظل، أو انقل الأصص إلى أكثر نقطة مشمسة.");
  }

  if (i.watering === "daily") {
    score += 2;
  } else if (i.watering === "weekly") {
    score += 1;
    notes.push("السقي أسبوعي؛ استخدم غطاءً للتربة (نشارة أو حصى) لتقليل التبخّر.");
  } else {
    notes.push("السقي محدود؛ ركّز على النباتات المحلية المتحمّلة للجفاف وفكّر في سقي بالتنقيط.");
  }

  if (i.area >= 4) score += 1;
  else notes.push("المساحة صغيرة؛ استفد من الزراعة العمودية والأصص المعلّقة.");

  if (i.climate === "hot_dry" && i.sunHours > 8)
    notes.push("في المناخ الحار تفيد مظلة خفيفة وقت الظهيرة لحماية النباتات الصغيرة.");
  if (i.spaceType === "roof") notes.push("تأكد من عزل السطح المائي وتحمّله لوزن الأحواض قبل الزراعة.");

  while (notes.length < 2) notes.push("ابدأ بعدد قليل من النباتات السهلة ثم توسّع تدريجيًا.");

  const rating: Rating = score >= 4 ? "good" : score >= 2 ? "medium" : "needs_improvement";
  return { rating, notes: notes.slice(0, 5) };
}
