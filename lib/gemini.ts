/**
 * طبقة الاتصال بـ Gemini، تعمل على الخادم فقط (ترمي خطأ إن استُوردت في المتصفح).
 * دورها في المنصة: يستخدمها المحلّل البيئي والمستشار الزراعي وراصد النمو.
 * الفكرة: طلب REST مباشر عبر fetch دون حزمة SDK، بمهلة زمنية، ويُطلب الرد بصيغة JSON مع مخطط
 * (responseSchema) ثم يُتحقق منه يدويًا؛ ومعها أدوات تحويل الصورة وتنظيف المصفوفات النصية.
 * مرتبطة بـ: lib/analysis.ts، و lib/recommend.ts، و lib/growth.ts.
 */
if (typeof window !== "undefined") {
  throw new Error("lib/gemini.ts must only run on the server");
}

export class GeminiError extends Error {}

export interface InlineImage {
  mimeType: string;
  base64: string;
}

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

/** يرسل نصًا وصورًا اختيارية إلى Gemini ويعيد كائن JSON (غير متحقق منه بعد) */
export async function generateJson(opts: {
  prompt: string;
  images?: InlineImage[];
  schema: Record<string, unknown>;
  timeoutMs?: number;
}): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new GeminiError("GEMINI_API_KEY is not set");
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  const parts: Record<string, unknown>[] = [{ text: opts.prompt }];
  for (const img of opts.images ?? []) {
    parts.push({ inline_data: { mime_type: img.mimeType, data: img.base64 } });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
            responseSchema: opts.schema,
          },
        }),
        signal: controller.signal,
        cache: "no-store",
      },
    );
    if (!res.ok) {
      throw new GeminiError(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!text) throw new GeminiError("Empty Gemini response");
    try {
      return JSON.parse(text);
    } catch {
      throw new GeminiError("Gemini returned invalid JSON");
    }
  } catch (e) {
    if (e instanceof GeminiError) throw e;
    if ((e as Error).name === "AbortError") throw new GeminiError("Gemini request timed out");
    throw new GeminiError(`Gemini request failed: ${(e as Error).message}`);
  } finally {
    clearTimeout(timer);
  }
}

/** يحوّل Blob (من Supabase Storage) إلى صورة مضمّنة */
export async function blobToInline(blob: Blob): Promise<InlineImage> {
  const buf = Buffer.from(await blob.arrayBuffer());
  return { mimeType: blob.type || "image/jpeg", base64: buf.toString("base64") };
}

// ---------- أدوات تحقق صغيرة لاستجابات Gemini ----------
export const isNonEmptyString = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

export function cleanStringArray(v: unknown, min: number, max: number): string[] | null {
  if (!Array.isArray(v)) return null;
  const arr = v
    .filter(isNonEmptyString)
    .map((s) => s.trim())
    .slice(0, max);
  return arr.length >= min ? arr : null;
}
