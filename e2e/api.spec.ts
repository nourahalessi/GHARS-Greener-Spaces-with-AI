// اختبارات الواجهة البرمجية العامة GET /api/plants وتصفيتها.
import { expect, test } from "@playwright/test";

test("GET /api/plants يعيد JSON صحيحًا بكل النباتات", async ({ request }) => {
  const res = await request.get("/api/plants");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/json");
  const body = await res.json();
  expect(Array.isArray(body.plants)).toBe(true);
  expect(body.count).toBe(body.plants.length);
  expect(body.count).toBeGreaterThan(0);
  expect(body.source).toContain("دليل النباتات بمنطقة الرياض");
  for (const p of body.plants) {
    expect(typeof p.id).toBe("number");
    expect(typeof p.name_ar).toBe("string");
    expect(["low", "medium", "high"]).toContain(p.water_need);
    expect(p.sun_min).toBeLessThanOrEqual(p.sun_max);
    expect(p.source_page).toBeGreaterThan(0);
  }
});

test("التصفية بنوع المساحة والماء", async ({ request }) => {
  const res = await request.get("/api/plants?space=roof&water=low");
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.filters).toEqual({ space: "roof", water: "low" });
  expect(body.count).toBeGreaterThan(0);
  for (const p of body.plants) {
    expect(p.space_types).toContain("roof");
    expect(p.water_need).toBe("low");
  }
});

for (const query of ["space=garage", "water=lots", "climate=arctic"]) {
  test(`قيمة غير صالحة (${query}) تعيد 400 برسالة عربية`, async ({ request }) => {
    const res = await request.get(`/api/plants?${query}`);
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/غير صحيحة\. القيم المسموحة:/);
  });
}
