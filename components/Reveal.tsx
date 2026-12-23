// غلاف حركة الظهور عند التمرير (IntersectionObserver)، مرة واحدة لكل قسم، ويتوقف مع prefers-reduced-motion.
"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * يُظهر محتواه بحركة دخول مرة واحدة عند وصوله إلى الشاشة (IntersectionObserver + CSS فقط).
 * - data-reveal="pending": العناصر مخفية بانتظار الظهور (لا يُضبط إلا بعد تحميل JS، فالمحتوى ظاهر دونه).
 * - data-reveal="done": تبدأ الحركات المعرّفة في globals.css (.reveal-img، .reveal-right، .reveal-left).
 * - مع prefers-reduced-motion لا تُضبط أي حالة: يظهر كل شيء مباشرة دون حركة.
 */
export default function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (
      !el ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    )
      return;
    el.dataset.reveal = "pending";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.reveal = "done";
        io.disconnect(); // مرة واحدة فقط
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
