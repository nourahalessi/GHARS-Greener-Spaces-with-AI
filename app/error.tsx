/**
 * صفحة الخطأ العامة: تظهر حين يتعذّر عرض صفحة بسبب خطأ غير متوقع.
 * دورها في المنصة: جزء من البنية العامة، تحمي كل الصفحات من شاشة فارغة.
 * الفكرة: مكوّن متصفح يعرض رسالة عربية مع زر «إعادة المحاولة» الذي يعيد عرض الصفحة (reset).
 * مرتبطة بـ: app/layout.tsx (تبقى الترويسة والتذييل ظاهرين حولها).
 */
"use client";

import { CloudOff } from "lucide-react";
import Image from "next/image";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page">
      <div className="card dots mx-auto max-w-md px-8 py-12 text-center">
        <div className="relative mx-auto mb-6 h-48 w-36">
          <div className="arch relative h-full w-full overflow-hidden bg-sand">
            <Image src="/images/cta/seedling-hand.webp" alt="" fill sizes="144px" className="object-cover" />
          </div>
          <span className="absolute -bottom-3 left-1/2 grid h-11 w-11 -translate-x-1/2 place-items-center rounded-full border-4 border-white bg-forest">
            <CloudOff className="h-5 w-5 text-sprout" aria-hidden />
          </span>
        </div>
        <h1 className="mb-2 font-display text-h2 font-bold text-forest">حدث خطأ غير متوقع</h1>
        <p className="mb-8 text-muted">لا تقلق، بياناتك محفوظة. أعد المحاولة بعد لحظات.</p>
        <button type="button" className="btn-primary" onClick={reset}>
          أعد المحاولة
        </button>
      </div>
    </div>
  );
}
