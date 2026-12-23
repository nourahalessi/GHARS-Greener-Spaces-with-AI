/**
 * التقاط صور المنصة للتوثيق (docs/screenshots/) من نسخة وضع العرض.
 * دوره في المنصة: البنية العامة للتوثيق؛ يشغّله السكربت npm run screenshots.
 * الفكرة: يستخدم خادم e2e على المنفذ 3100 إن كان يعمل، وإلا يشغّله ويوقفه في النهاية؛ يفعّل reducedMotion
 * فتظهر كل الأقسام دون حركة، ويخفي شريط وضع العرض بحقن CSS أثناء الالتقاط فقط، ثم يحفظ الصور بصيغة WebP.
 * الصور الكاملة تُلتقط بعد مدّ ارتفاع نافذة المتصفح إلى طول الصفحة، فتغطي الخلفيات الثابتة (fixed) الصفحة كلها
 * وتُحمَّل كل الصور الكسولة. مرتبطة بـ: scripts/e2e-server.mjs (الخادم)، و README.md (عرض الصور).
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const PORT = process.env.E2E_PORT || "3100";
const BASE = `http://localhost:${PORT}`;
const OUT = "docs/screenshots";
const MAX_BYTES = 800 * 1024;
const PROJECT = "11111111-1111-4111-8111-111111111111"; // مشروع «سطح» التجريبي (lib/demo.ts)
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };

/** الصور: full = الطول الكامل للصفحة، وإلا الجزء الظاهر فقط */
const SHOTS = [
  { name: "home-hero", path: "/", ...DESKTOP, full: false },
  { name: "home", path: "/", ...DESKTOP, full: true },
  { name: "analyze", path: "/analyze", ...DESKTOP, full: true },
  { name: "plan", path: `/projects/${PROJECT}/plan`, ...DESKTOP, full: true },
  { name: "growth", path: `/projects/${PROJECT}/growth`, ...DESKTOP, full: true },
  { name: "projects", path: "/projects", ...DESKTOP, full: true },
  { name: "about", path: "/about", ...DESKTOP, full: true },
  { name: "mobile-home", path: "/", ...MOBILE, full: true },
  { name: "mobile-analyze", path: "/analyze", ...MOBILE, full: true },
  { name: "mobile-plan", path: `/projects/${PROJECT}/plan`, ...MOBILE, full: true },
];

/** CSS للالتقاط فقط: إخفاء شريط وضع العرض، وإيقاف المؤشر الوامض */
const CAPTURE_CSS = `
  body > div.bg-deep { display: none !important; }
  * { caret-color: transparent !important; }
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

/** انتظار اكتمال تحميل كل الصور في الصفحة (ومنها صور الخلفية عبر next/image) */
async function waitForImages(page) {
  await page.waitForFunction(
    () => [...document.images].every((i) => i.complete && i.naturalWidth > 0),
    null,
    {
      timeout: 60_000,
    },
  );
  await page.waitForLoadState("networkidle");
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
// حذف الصور القديمة حتى لا يبقى في المجلد إلا ما يلتقطه هذا السكربت
for (const f of readdirSync(OUT)) rmSync(`${OUT}/${f}`);

const browser = await chromium.launch();
try {
  for (const shot of SHOTS) {
    const context = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await page.goto(BASE + shot.path, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: CAPTURE_CSS });

    if (shot.full) {
      // مدّ النافذة إلى طول الصفحة حتى يستقر (قد يتغيّر الطول قليلًا بعد إعادة التخطيط)
      for (let i = 0; i < 5; i++) {
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        if (h === page.viewportSize().height) break;
        await page.setViewportSize({ width: shot.width, height: h });
        await page.waitForTimeout(300);
      }
    }
    await waitForImages(page);
    await page.waitForTimeout(800);
    const raw = await page.screenshot({ fullPage: shot.full });
    await context.close();

    // WebP بجودة 80، وتخفيض الجودة تدريجيًا فقط إن تجاوزت الصورة 800KB
    let webp = null;
    let quality = 80;
    for (; quality >= 50; quality -= 10) {
      webp = await sharp(raw).webp({ quality, effort: 6 }).toBuffer();
      if (webp.length <= MAX_BYTES) break;
    }
    writeFileSync(`${OUT}/${shot.name}.webp`, webp);
    const { width, height } = await sharp(webp).metadata();
    console.log(`${shot.name}.webp  ${width}×${height}  q${quality}  ${Math.round(webp.length / 1024)}KB`);
  }
} finally {
  await browser.close();
  if (server) killTree(server);
}
