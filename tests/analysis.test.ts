// اختبارات المحلّل البيئي (lib/analysis.ts): التحقق من رد Gemini، والتقييم البديل بالقواعد، دون اتصال حقيقي.
import { analyzeWithGemini, analyzeWithRules, parseAnalysis, type AnalysisInput } from "@/lib/analysis";
import { generateJson } from "@/lib/gemini";
import { RATINGS } from "@/lib/constants";

jest.mock("@/lib/gemini", () => ({
  ...jest.requireActual("@/lib/gemini"),
  generateJson: jest.fn(),
}));
const mockGenerate = generateJson as jest.MockedFunction<typeof generateJson>;

const base: AnalysisInput = {
  cityName: "الرياض",
  climate: "hot_dry",
  spaceType: "yard",
  area: 20,
  sunHours: 6,
  watering: "daily",
};

describe("parseAnalysis", () => {
  it("يقبل ردًا صحيحًا بين 2 و5 ملاحظات", () => {
    expect(parseAnalysis({ rating: "good", notes: ["أ", "ب"] })).toEqual({
      rating: "good",
      notes: ["أ", "ب"],
    });
    expect(
      parseAnalysis({ rating: "needs_improvement", notes: ["1", "2", "3", "4", "5"] })?.notes,
    ).toHaveLength(5);
  });

  it("يأخذ أول 5 ملاحظات ويتجاهل الفارغة", () => {
    const r = parseAnalysis({ rating: "medium", notes: ["1", "", "2", "3", "4", "5", "6"] });
    expect(r?.notes).toEqual(["1", "2", "3", "4", "5"]);
  });

  it.each([
    ["تقييم غير معروف", { rating: "excellent", notes: ["أ", "ب"] }],
    ["ملاحظة واحدة", { rating: "good", notes: ["أ"] }],
    ["ملاحظات ليست مصفوفة", { rating: "good", notes: "أ" }],
    ["بلا تقييم", { notes: ["أ", "ب"] }],
    ["ليس كائنًا", "good"],
    ["null", null],
  ])("يرفض الرد عند %s", (_label, raw) => {
    expect(parseAnalysis(raw)).toBeNull();
  });

  it("يحدّ طول الملاحظة بـ 400 حرف", () => {
    expect(parseAnalysis({ rating: "good", notes: ["أ".repeat(500), "ب"] })?.notes[0]).toHaveLength(400);
  });
});

describe("analyzeWithGemini (Gemini وهمي)", () => {
  const image = { mimeType: "image/jpeg", base64: "AAAA" };

  it("يعيد النتيجة المتحقق منها", async () => {
    mockGenerate.mockResolvedValueOnce({ rating: "medium", notes: ["أ", "ب"] });
    await expect(analyzeWithGemini(base, image)).resolves.toEqual({ rating: "medium", notes: ["أ", "ب"] });
    expect(mockGenerate.mock.calls[0][0].images).toEqual([image]);
  });

  it("يرمي خطأً عند رد غير صالح", async () => {
    mockGenerate.mockResolvedValueOnce({ rating: "great", notes: [] });
    await expect(analyzeWithGemini(base, image)).rejects.toThrow("Invalid analysis JSON shape");
  });
});

describe("analyzeWithRules", () => {
  it("يعطي «جيد» لشمس كافية وسقي يومي ومساحة واسعة", () => {
    expect(analyzeWithRules(base).rating).toBe("good");
  });

  it("يعطي «متوسط» لشمس جزئية وسقي أسبوعي", () => {
    const r = analyzeWithRules({ ...base, sunHours: 4, watering: "weekly" });
    expect(r.rating).toBe("medium");
    expect(r.notes.some((n) => n.includes("أسبوعي"))).toBe(true);
  });

  it("يعطي «يحتاج إلى تحسين» لشمس قليلة وسقي محدود ومساحة صغيرة", () => {
    const r = analyzeWithRules({ ...base, sunHours: 1, watering: "limited", area: 2 });
    expect(r.rating).toBe("needs_improvement");
    expect(r.notes.some((n) => n.includes("المساحة صغيرة"))).toBe(true);
  });

  it("يضيف ملاحظة العزل للأسطح وملاحظة الظل للشمس الطويلة", () => {
    const r = analyzeWithRules({ ...base, spaceType: "roof", sunHours: 10 });
    expect(r.notes.some((n) => n.includes("عزل السطح"))).toBe(true);
    expect(r.notes.some((n) => n.includes("مظلة"))).toBe(true);
  });

  it.each([
    { ...base },
    { ...base, sunHours: 0, watering: "limited" as const, area: 1, spaceType: "roof" as const },
    { ...base, sunHours: 12, spaceType: "roof" as const, watering: "weekly" as const, area: 2 },
  ])("يعيد دائمًا تقييمًا صالحًا و2–5 ملاحظات (%#)", (input) => {
    const r = analyzeWithRules(input);
    expect(RATINGS).toContain(r.rating);
    expect(r.notes.length).toBeGreaterThanOrEqual(2);
    expect(r.notes.length).toBeLessThanOrEqual(5);
  });
});
