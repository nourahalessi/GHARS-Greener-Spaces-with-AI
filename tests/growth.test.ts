// اختبارات راصد النمو (lib/growth.ts): التحقق من رد Gemini في المقارنة، دون اتصال حقيقي.
import { compareWithGemini, parseComparison } from "@/lib/growth";
import { generateJson } from "@/lib/gemini";

jest.mock("@/lib/gemini", () => ({
  ...jest.requireActual("@/lib/gemini"),
  generateJson: jest.fn(),
}));
const mockGenerate = generateJson as jest.MockedFunction<typeof generateJson>;

const valid = {
  change: "زادت كثافة الأوراق وظهرت براعم جديدة.",
  plant_status: "الحالة جيدة دون علامات ذبول.",
  tips: ["اسقِ صباحًا.", "أضف نشارة حول الجذور.", "قلّم الأفرع اليابسة."],
};

describe("parseComparison", () => {
  it("يقبل ردًا فيه 3 نصائح بالضبط", () => {
    expect(parseComparison(valid)).toEqual(valid);
  });

  it("يقص المسافات الزائدة", () => {
    const r = parseComparison({ ...valid, change: "  تغيّر واضح  ", tips: [" أ ", "ب", "ج"] });
    expect(r?.change).toBe("تغيّر واضح");
    expect(r?.tips).toEqual(["أ", "ب", "ج"]);
  });

  it.each([
    ["نصيحتان", ["أ", "ب"]],
    ["لا نصائح", []],
    ["نصائح فارغة", ["أ", " ", ""]],
    ["ليست مصفوفة", "أ، ب، ج"],
  ])("يرفض الرد عند %s", (_label, tips) => {
    expect(parseComparison({ ...valid, tips })).toBeNull();
  });

  it("يأخذ أول 3 نصائح إن زادت", () => {
    expect(parseComparison({ ...valid, tips: ["1", "2", "3", "4"] })?.tips).toEqual(["1", "2", "3"]);
  });

  it("يرفض الرد الناقص أو غير الكائن", () => {
    expect(parseComparison({ ...valid, change: "" })).toBeNull();
    expect(parseComparison({ ...valid, plant_status: 5 })).toBeNull();
    expect(parseComparison(null)).toBeNull();
    expect(parseComparison("نص")).toBeNull();
  });

  it("يحدّ طول النصوص", () => {
    const r = parseComparison({ ...valid, change: "أ".repeat(900), tips: ["ب".repeat(400), "ج", "د"] });
    expect(r?.change).toHaveLength(800);
    expect(r?.tips[0]).toHaveLength(300);
  });
});

describe("compareWithGemini (Gemini وهمي)", () => {
  const opts = {
    older: { mimeType: "image/jpeg", base64: "AAAA" },
    newer: { mimeType: "image/jpeg", base64: "BBBB" },
    olderDate: "2026-01-01T00:00:00Z",
    newerDate: "2026-01-15T00:00:00Z",
    plantNames: ["الريحان"],
  };

  it("يعيد المقارنة عند صحة الرد", async () => {
    mockGenerate.mockResolvedValueOnce(valid);
    await expect(compareWithGemini(opts)).resolves.toEqual(valid);
    expect(mockGenerate).toHaveBeenCalledTimes(1);
    expect(mockGenerate.mock.calls[0][0].prompt).toContain("14 يومًا");
  });

  it("يرمي خطأً عند رد بنصيحتين فقط", async () => {
    mockGenerate.mockResolvedValueOnce({ ...valid, tips: ["أ", "ب"] });
    await expect(compareWithGemini(opts)).rejects.toThrow("Invalid comparison JSON shape");
  });
});
