// اختبارات المستشار الزراعي (lib/recommend.ts): التصفية، والتحقق من رد Gemini، والترتيب بالقواعد.
import { filterCandidates, rankWithGemini, rankWithRules, type Criteria } from "@/lib/recommend";
import { generateJson } from "@/lib/gemini";
import { DEMO_PLANTS } from "@/lib/demo-seed";
import { WATER_COMPAT } from "@/lib/constants";

jest.mock("@/lib/gemini", () => ({
  ...jest.requireActual("@/lib/gemini"),
  generateJson: jest.fn(),
}));
const mockGenerate = generateJson as jest.MockedFunction<typeof generateJson>;

const criteria: Criteria = {
  climate: "hot_dry",
  cityName: "الرياض",
  spaceType: "balcony",
  sunHours: 6,
  watering: "weekly",
  area: 8,
};
const candidates = filterCandidates(DEMO_PLANTS, criteria);
const ids = candidates.map((p) => p.id);

describe("filterCandidates", () => {
  it("يُبقي النباتات المطابقة لنوع المساحة والسقي والشمس فقط", () => {
    expect(candidates.length).toBeGreaterThanOrEqual(3);
    for (const p of candidates) {
      expect(p.space_types).toContain("balcony");
      expect(WATER_COMPAT.weekly).toContain(p.water_need);
      expect(p.sun_min - 2).toBeLessThanOrEqual(6);
      expect(p.sun_max + 2).toBeGreaterThanOrEqual(6);
    }
  });

  it("السقي المحدود لا يقبل إلا الاحتياج المنخفض", () => {
    const r = filterCandidates(DEMO_PLANTS, { ...criteria, watering: "limited" });
    expect(r.every((p) => p.water_need === "low")).toBe(true);
  });
});

describe("rankWithGemini (Gemini وهمي)", () => {
  it("يقبل التوصيات الصحيحة بترتيب Gemini", async () => {
    mockGenerate.mockResolvedValueOnce({
      recommendations: [
        { plant_id: ids[2], reason: "سبب ثالث" },
        { plant_id: ids[0], reason: " سبب أول " },
        { plant_id: ids[1], reason: "سبب ثانٍ" },
      ],
    });
    const r = await rankWithGemini(criteria, candidates);
    expect(r.map((x) => x.plant.id)).toEqual([ids[2], ids[0], ids[1]]);
    expect(r[1].reason).toBe("سبب أول");
  });

  it("يحذف النباتات خارج القائمة والمكررة والتي بلا سبب، ثم يكمل حتى 3 بالقواعد", async () => {
    mockGenerate.mockResolvedValueOnce({
      recommendations: [
        { plant_id: 99999, reason: "نبات مخترع" },
        { plant_id: ids[0], reason: "سبب" },
        { plant_id: ids[0], reason: "مكرر" },
        { plant_id: ids[1], reason: "" },
      ],
    });
    const r = await rankWithGemini(criteria, candidates);
    const got = r.map((x) => x.plant.id);
    expect(got).not.toContain(99999);
    expect(got[0]).toBe(ids[0]);
    expect(new Set(got).size).toBe(got.length);
    expect(r).toHaveLength(3);
    expect(got.every((id) => ids.includes(id))).toBe(true);
  });

  it("لا يتجاوز 5 توصيات", async () => {
    mockGenerate.mockResolvedValueOnce({
      recommendations: ids.slice(0, 7).map((id) => ({ plant_id: id, reason: "سبب" })),
    });
    expect(await rankWithGemini(criteria, candidates)).toHaveLength(5);
  });

  it.each([[null], [{}], [{ recommendations: "نص" }]])(
    "يرمي خطأً عند رد بلا مصفوفة توصيات (%p)",
    async (raw) => {
      mockGenerate.mockResolvedValueOnce(raw);
      await expect(rankWithGemini(criteria, candidates)).rejects.toThrow("Invalid recommend JSON");
    },
  );

  it("يرمي خطأً إن لم يبقَ أي نبات صالح ولا مرشّحين", async () => {
    mockGenerate.mockResolvedValueOnce({ recommendations: [{ plant_id: 1, reason: "سبب" }] });
    await expect(rankWithGemini(criteria, [])).rejects.toThrow("No valid recommendations");
  });
});

describe("rankWithRules", () => {
  it("يعيد حتى 5 نباتات من المرشّحين فقط مع سبب عربي", () => {
    const r = rankWithRules(criteria, candidates);
    expect(r.length).toBe(Math.min(5, candidates.length));
    for (const { plant, reason } of r) {
      expect(ids).toContain(plant.id);
      expect(reason).toContain("شرفة");
      expect(reason).toContain("أسبوعي");
    }
  });

  it("يؤخر الأشجار في الشرفات والأسطح", () => {
    const tree = DEMO_PLANTS.find((p) => p.mature_size.startsWith("شجرة"))!;
    const shrub = DEMO_PLANTS.find(
      (p) => p.id !== tree.id && !/شجرة|نخلة/.test(p.mature_size) && p.water_need === tree.water_need,
    )!;
    const r = rankWithRules({ ...criteria, sunHours: 8, watering: "daily" }, [tree, shrub]);
    expect(r[0].plant.id).toBe(shrub.id);
  });

  it("يعيد قائمة فارغة إن لم يوجد مرشّحون", () => {
    expect(rankWithRules(criteria, [])).toEqual([]);
  });
});
