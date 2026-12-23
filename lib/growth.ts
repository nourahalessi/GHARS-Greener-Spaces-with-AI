/**
 * منطق راصد النمو (الوظيفة الثالثة): مقارنة أحدث صورتين لمشروع بـ Gemini.
 * دوره في المنصة: يستخدمه /api/compare لإعداد تقرير المتابعة.
 * الفكرة: يرسل الصورتين وأسماء نباتات الخطة مع مخطط JSON، ويقبل الرد فقط إذا احتوى وصف التغيّر
 * وحالة النباتات وثلاث نصائح بالضبط.
 * مرتبطة بـ: lib/gemini.ts، و app/api/compare/route.ts.
 */
import { cleanStringArray, generateJson, isNonEmptyString, type InlineImage } from "./gemini";

export interface GrowthComparison {
  change: string;
  plant_status: string;
  tips: string[];
}

const SCHEMA = {
  type: "OBJECT",
  properties: {
    change: { type: "STRING" },
    plant_status: { type: "STRING" },
    tips: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["change", "plant_status", "tips"],
};

export function parseComparison(raw: unknown): GrowthComparison | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (!isNonEmptyString(r.change) || !isNonEmptyString(r.plant_status)) return null;
  const tips = cleanStringArray(r.tips, 3, 3);
  if (!tips) return null;
  return {
    change: r.change.trim().slice(0, 800),
    plant_status: r.plant_status.trim().slice(0, 600),
    tips: tips.map((t) => t.slice(0, 300)),
  };
}

export async function compareWithGemini(opts: {
  older: InlineImage;
  newer: InlineImage;
  olderDate: string;
  newerDate: string;
  plantNames: string[];
}): Promise<GrowthComparison> {
  const days = Math.max(
    0,
    Math.round((Date.parse(opts.newerDate) - Date.parse(opts.olderDate)) / 86_400_000),
  );
  const prompt = `أنت خبير متابعة نمو النباتات لمبتدئين.
المستخدم يسكن في مدينة الرياض بالمملكة العربية السعودية (مناخ حار جاف)، فاجعل نصائحك ملائمة لظروفها.
الصورة الأولى أقدم، والصورة الثانية أحدث، والفارق بينهما ${days} يومًا تقريبًا.
${opts.plantNames.length ? `النباتات في خطة الغرس: ${opts.plantNames.join("، ")}.` : ""}
قارن بين الصورتين وأعد JSON بالعربية:
- change: وصف التغيّر الملحوظ (نمو، كثافة، لون، أزهار، مساحة مغطاة) في 2–3 جمل.
- plant_status: الحالة العامة للنباتات (جيدة/تحتاج انتباهًا) مع علامات تدل على ذلك كالاصفرار أو الذبول.
- tips: ثلاث نصائح عناية عملية بالضبط، كل نصيحة جملة واحدة.
إن لم يظهر تغيّر واضح أو كانت الصور غير واضحة، فاذكر ذلك بصدق. لا تشخّص أمراض النبات.`;

  const raw = await generateJson({
    prompt,
    images: [opts.older, opts.newer],
    schema: SCHEMA,
    timeoutMs: 18000,
  });
  const parsed = parseComparison(raw);
  if (!parsed) throw new Error("Invalid comparison JSON shape");
  return parsed;
}
