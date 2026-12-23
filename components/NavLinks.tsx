// روابط التنقل الرئيسية في الترويسة وقائمة الجوال، مع إبراز الصفحة الحالية (aria-current).
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "الرئيسية", match: (p: string) => p === "/" },
  { href: "/projects", label: "مشاريعي", match: (p: string) => p.startsWith("/projects") },
  { href: "/analyze", label: "تحليل مساحة جديدة", match: (p: string) => p.startsWith("/analyze") },
  { href: "/about", label: "عن غرس", match: (p: string) => p.startsWith("/about") },
];

/**
 * روابط التنقل. الصفحة الحالية تُبرز بخط عريض وخط سفلي و aria-current (لا باللون وحده).
 * فوق صورة البطل (الترويسة شفافة) يصبح النص أبيض عبر group-data.
 * vertical: عرض عمودي داخل قائمة الجوال.
 */
export default function NavLinks({ vertical = false }: { vertical?: boolean }) {
  const path = usePathname() ?? "/";
  return (
    <ul className={vertical ? "flex flex-col gap-1" : "flex items-center gap-1 text-sm font-medium"}>
      {LINKS.map((l) => {
        const active = l.match(path);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={
                vertical
                  ? `flex min-h-11 items-center rounded-2xl px-4 ${active ? "bg-tint-leaf font-bold text-forest" : "text-ink hover:bg-cream"}`
                  : `relative inline-flex min-h-11 items-center rounded-full px-4 transition after:absolute after:inset-x-4 after:bottom-2 after:h-0.5 after:rounded-full after:transition ${
                      active
                        ? "font-bold text-forest after:bg-leaf group-data-[transparent=true]:text-white group-data-[transparent=true]:after:bg-sprout"
                        : "text-ink/80 after:bg-transparent hover:text-forest group-data-[transparent=true]:text-white/90 group-data-[transparent=true]:hover:text-white"
                    }`
              }
            >
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
