/**
 * التقاط صور المنصة للتوثيق (docs/screenshots/) من نسخة وضع العرض.
 * دوره في المنصة: البنية العامة للتوثيق؛ يشغّله السكربت npm run screenshots.
 * الفكرة: يستخدم خادم e2e على المنفذ 3100 إن كان يعمل، وإلا يشغّله ويوقفه في النهاية؛ يفعّل reducedMotion
 * فتظهر كل الأقسام دون حركة، ويخفي شريط وضع العرض بحقن CSS أثناء الالتقاط فقط، ثم يحفظ الصور بصيغة WebP.
 * الصور الكاملة تُلتقط بعد مدّ ارتفاع نافذة المتصفح إلى طول الصفحة، فتغطي الخلفيات الثابتة (fixed) الصفحة كلها
 * وتُحمَّل كل الصور الكسولة. شاشات الجوال تُلتقط بحجم الشاشة الظاهر، ثم تُجمع في صورة واحدة (mobile-showcase)
 * داخل إطارات جوال مرسومة بـ CSS في صفحة HTML مؤقتة تُحذف بعد الالتقاط.
 * مرتبطة بـ: scripts/e2e-server.mjs (الخادم)، و README.md (عرض الصور).
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const PORT = process.env.E2E_PORT || "3100";
const BASE = `http://localhost:${PORT}`;
const OUT = "docs/screenshots";
const MAX_BYTES = 800 * 1024;
const SHOWCASE_MAX_BYTES = 400 * 1024;
const PROJECT = "11111111-1111-4111-8111-111111111111"; // مشروع «سطح» التجريبي (lib/demo.ts)
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };

/**
 * الصور: full = الطول الكامل للصفحة، وإلا الجزء الظاهر فقط؛ showcase = شاشة جوال تُجمع في mobile-showcase.webp
 * ولا تُحفظ وحدها.
 * صفحة المتابعة (growth.webp) لا تُلتقط هنا عمدًا: صورتها الحالية لقطة حقيقية من حساب فعلي فيها صور وتقرير
 * حقيقي من Gemini، ونسخة وضع العرض ستستبدلها لو أُعيد التقاطها تلقائيًا.
 */
const SHOTS = [
  { name: "home-hero", path: "/", ...DESKTOP, full: false },
  { name: "home", path: "/", ...DESKTOP, full: true },
  { name: "analyze", path: "/analyze", ...DESKTOP, full: true },
  { name: "plan", path: `/projects/${PROJECT}/plan`, ...DESKTOP, full: true },
  { name: "projects", path: "/projects", ...DESKTOP, full: true },
  { name: "about", path: "/about", ...DESKTOP, full: true },
  { name: "mobile-home", path: "/", ...MOBILE, full: false, showcase: true },
  { name: "mobile-analyze", path: "/analyze", ...MOBILE, full: false, showcase: true },
  { name: "mobile-plan", path: `/projects/${PROJECT}/plan`, ...MOBILE, full: false, showcase: true },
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

/** صفحة العرض: ثلاث شاشات جوال متجاورة داخل إطارات داكنة بحواف دائرية ونتوء كاميرا وظل ناعم */
function showcaseHtml(screens) {
  const phones = screens
    .map(
      (png) =>
        `<div class="phone"><div class="screen"><img src="data:image/png;base64,${png.toString("base64")}" alt=""><span class="notch"></span></div></div>`,
    )
    .join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    html, body { margin: 0; background: #f3f7f4; }
    .stage { width: 1400px; display: flex; justify-content: space-evenly; padding: 56px 0 84px; }
    .phone { background: #1b1f1d; padding: 12px; border-radius: 56px;
      box-shadow: 0 30px 60px rgba(16, 48, 32, 0.18), 0 10px 24px rgba(0, 0, 0, 0.12), inset 0 0 0 2px #2c322f; }
    .screen { position: relative; width: 360px; height: 779px; border-radius: 44px; overflow: hidden; background: #fff; }
    .screen img { display: block; width: 100%; height: 100%; }
    .notch { position: absolute; top: 11px; left: 50%; width: 96px; height: 26px; margin-left: -48px;
      border-radius: 13px; background: #0d0f0e; }
  </style></head><body><div class="stage">${phones}</div></body></html>`;
}

/** WebP بجودة 80، وتخفيض الجودة تدريجيًا فقط إن تجاوزت الصورة الحد */
async function saveWebp(name, raw, maxBytes) {
  let webp = null;
  let quality = 80;
  for (; quality >= 50; quality -= 10) {
    webp = await sharp(raw).webp({ quality, effort: 6 }).toBuffer();
    if (webp.length <= maxBytes) break;
  }
  writeFileSync(`${OUT}/${name}.webp`, webp);
  const { width, height } = await sharp(webp).metadata();
  console.log(`${name}.webp  ${width}×${height}  q${quality}  ${Math.round(webp.length / 1024)}KB`);
}

/**
 * انتظار اكتمال تحميل الصور (ومنها صور الخلفية عبر next/image). في لقطات الجزء الظاهر تُنتظر صور النافذة فقط،
 * لأن الصور الكسولة أسفلها لا تُحمَّل أصلًا.
 */
async function waitForImages(page, visibleOnly = false) {
  await page.waitForFunction(
    (onlyVisible) =>
      [...document.images]
        .filter((i) => {
          if (!onlyVisible) return true;
          const r = i.getBoundingClientRect();
          return r.bottom > 0 && r.top < innerHeight && r.width > 0;
        })
        .every((i) => i.complete && i.naturalWidth > 0),
    visibleOnly,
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

// الصور تُكتب فوق نسخها السابقة؛ لا يُحذف شيء من المجلد حتى تبقى growth.webp الحقيقية
mkdirSync(OUT, { recursive: true });
const screens = [];

const browser = await chromium.launch();
try {
  for (const shot of SHOTS) {
    const context = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      reducedMotion: "reduce",
      // شاشات الجوال بدقة مضاعفة لتبقى حادة بعد تصغيرها داخل الإطار
      deviceScaleFactor: shot.showcase ? 2 : 1,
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
    await waitForImages(page, !shot.full);
    await page.waitForTimeout(800);
    const raw = await page.screenshot({ fullPage: shot.full });
    await context.close();

    if (shot.showcase) screens.push(raw);
    else await saveWebp(shot.name, raw, MAX_BYTES);
  }

  // صورة الجوال المجمّعة: صفحة HTML مؤقتة خارج المشروع، تُلتقط ثم تُحذف
  const tmpHtml = join(tmpdir(), `ghars-showcase-${process.pid}.html`);
  writeFileSync(tmpHtml, showcaseHtml(screens));
  try {
    const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    const page = await context.newPage();
    await page.goto(pathToFileURL(tmpHtml).href, { waitUntil: "load" });
    await waitForImages(page);
    const raw = await page.locator(".stage").screenshot();
    await context.close();
    await saveWebp("mobile-showcase", raw, SHOWCASE_MAX_BYTES);
  } finally {
    rmSync(tmpHtml, { force: true });
  }
} finally {
  await browser.close();
  if (server) killTree(server);
}
