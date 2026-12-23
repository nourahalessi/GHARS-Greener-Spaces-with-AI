/**
 * التقاط صور المنصة للتوثيق (docs/screenshots/) من نسخة وضع العرض.
 * دوره في المنصة: البنية العامة للتوثيق؛ يشغّله السكربت npm run screenshots.
 * الفكرة: يستخدم خادم e2e على المنفذ 3100 إن كان يعمل، وإلا يشغّله ويوقفه في النهاية؛ يخفي شريط وضع العرض
 * ويوقف الحركات بحقن CSS أثناء الالتقاط فقط، ثم يضغط كل صورة PNG بلوحة ألوان حتى تكون أقل من 300KB.
 * مرتبطة بـ: scripts/e2e-server.mjs (الخادم)، و README.md (عرض الصور).
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const PORT = process.env.E2E_PORT || "3100";
const BASE = `http://localhost:${PORT}`;
const OUT = "docs/screenshots";
const MAX_BYTES = 300 * 1024;
const PROJECT = "11111111-1111-4111-8111-111111111111"; // مشروع «سطح» التجريبي (lib/demo.ts)

/** الصور: المسار، والعرض والارتفاع، وعنصر اختياري يُمرَّر إليه قبل الالتقاط */
const SHOTS = [
  { name: "home", path: "/", width: 1440, height: 900 },
  { name: "analyze", path: "/analyze", width: 1440, height: 900 },
  {
    name: "plan",
    path: `/projects/${PROJECT}/plan`,
    width: 1440,
    height: 900,
    scrollTo: 'h2:has-text("خطتك المحفوظة")',
  },
  {
    name: "growth",
    path: `/projects/${PROJECT}/growth`,
    width: 1440,
    height: 1100,
    scrollTo: 'h2:has-text("مقارنة قبل وبعد")',
  },
  { name: "projects", path: "/projects", width: 1440, height: 900 },
  { name: "about", path: "/about", width: 1440, height: 900 },
  { name: "mobile", path: "/", width: 390, height: 844 },
];

/** CSS للالتقاط فقط: إخفاء شريط وضع العرض، وإيقاف الحركات، وإظهار عناصر حركة الظهور */
const CAPTURE_CSS = `
  body > div.bg-deep { display: none !important; }
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
  [data-reveal] * { opacity: 1 !important; }
`;

async function isUp() {
  try {
    const res = await fetch(BASE, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}

/** إيقاف الخادم وكل عملياته الفرعية (next start) */
function killTree(child) {
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"]);
  else child.kill("SIGTERM");
}

let server = null;
if (!(await isUp())) {
  console.log("تشغيل خادم وضع العرض (بناء ثم تشغيل)…");
  server = spawn(process.execPath, ["scripts/e2e-server.mjs"], { stdio: "inherit" });
  const deadline = Date.now() + 10 * 60_000;
  while (!(await isUp())) {
    if (Date.now() > deadline || server.exitCode !== null) {
      if (server.exitCode === null) killTree(server);
      throw new Error("تعذّر تشغيل خادم وضع العرض");
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
try {
  for (const shot of SHOTS) {
    const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } });
    await page.goto(BASE + shot.path, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: CAPTURE_CSS });
    if (shot.scrollTo) {
      // يبدأ القسم تحت الترويسة الثابتة مباشرة (80px + مسافة)
      await page
        .locator(shot.scrollTo)
        .first()
        .evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 112));
    }
    // انتظار تحميل الصور الظاهرة في الشاشة فقط (الصور الكسولة خارجها لا تُحمَّل)
    await page.waitForFunction(() =>
      [...document.images]
        .filter((i) => {
          const r = i.getBoundingClientRect();
          return r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
        })
        .every((i) => i.complete),
    );
    await page.waitForTimeout(600);
    const raw = await page.screenshot();
    await page.close();

    // ضغط بلوحة ألوان، ثم تصغير العرض تدريجيًا إن بقيت الصورة أكبر من 300KB
    let png = null;
    search: for (const scale of [1, 0.9, 0.8, 0.7]) {
      const resized = await sharp(raw)
        .resize({ width: Math.round(shot.width * scale) })
        .toBuffer();
      for (const colors of [256, 128, 64]) {
        png = await sharp(resized)
          .png({ palette: true, colors, quality: 85, effort: 10, compressionLevel: 9 })
          .toBuffer();
        if (png.length <= MAX_BYTES) break search;
      }
    }
    writeFileSync(`${OUT}/${shot.name}.png`, png);
    console.log(`${shot.name}.png  ${Math.round(png.length / 1024)}KB`);
  }
} finally {
  await browser.close();
  if (server) killTree(server);
}
