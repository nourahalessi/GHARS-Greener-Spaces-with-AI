/**
 * الغلاف التفاعلي للترويسة: الشفافية فوق الصور، وقائمة الجوال.
 * دوره في المنصة: البنية العامة للتنقل في كل الصفحات.
 * الفكرة: في الرئيسية وصفحتي الدخول و«عن غرس» تكون الترويسة شفافة بنص أبيض حتى التمرير، وفي غيرها بيضاء؛
 * وعلى الجوال يفتح زر القائمة لوحة الروابط، وتُغلق بـ Escape أو بالانتقال، ويُخفى زر «الدخول» في /auth.
 * مرتبطة بـ: components/NavLinks.tsx (الروابط)، و components/Header.tsx.
 */
"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import NavLinks from "./NavLinks";

/**
 * غلاف الترويسة:
 * - في الرئيسية وصفحتي الدخول و«عن غرس»: شفافة فوق الصورة (نص أبيض)، ثم بيضاء زجاجية بعد التمرير.
 * - في الصفحات الأخرى: بيضاء زجاجية دائمًا.
 * - على الجوال: زر قائمة (44×44، aria-expanded، aria-label عربي) يفتح لوحة الروابط، وتُغلق بـ Escape أو بالتنقل.
 * ارتفاعها ثابت h-20 (80px)، ويستخدمه بطل الرئيسية ليمتد تحتها (-mt-20).
 */
export default function HeaderShell({ auth }: { auth: ReactNode }) {
  const path = usePathname() ?? "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // إغلاق القائمة عند الانتقال لصفحة أخرى
  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // شفافة فوق الصور الممتدة تحت الترويسة: بطل الرئيسية، وخلفيتا صفحتي الدخول و«عن غرس»
  const transparent = ["/", "/auth", "/about"].includes(path) && !scrolled && !open;
  // في صفحة الدخول نفسها لا معنى لزر «الدخول» في الترويسة
  const showAuth = path !== "/auth";

  return (
    <header
      data-transparent={transparent}
      className={`group sticky top-0 z-40 transition-colors duration-300 ${
        transparent
          ? "bg-transparent"
          : "border-b border-line/70 bg-white/85 shadow-[0_10px_30px_-22px_rgb(6_43_32/0.45)] backdrop-blur-xl"
      }`}
    >
      <nav aria-label="التنقل الرئيسي" className="container-page flex h-20 items-center gap-4">
        <Link href="/" className="flex min-h-11 shrink-0 items-center rounded-xl">
          <Image
            // فوق البطل الداكن: النسخة البيضاء logo-white.png، وفوق الأبيض: الشعار الأصلي (دون أي فلتر)
            src={transparent ? "/logo-white.png" : "/logo.png"}
            alt="غرس — الصفحة الرئيسية"
            width={61}
            height={44}
            priority
            className="h-11 w-auto"
          />
        </Link>

        <div className="hidden flex-1 justify-center lg:flex">
          <NavLinks />
        </div>

        <div className="ms-auto hidden items-center gap-2 lg:flex">{showAuth && auth}</div>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
          className="ms-auto grid h-11 w-11 place-items-center rounded-full border border-field text-forest transition hover:bg-tint group-data-[transparent=true]:border-white/50 group-data-[transparent=true]:text-white lg:hidden"
        >
          {open ? (
            <X className="h-[18px] w-[18px]" aria-hidden />
          ) : (
            <Menu className="h-[18px] w-[18px]" aria-hidden />
          )}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="container-page pb-4 lg:hidden">
          <div className="card space-y-3 p-4">
            <NavLinks vertical />
            {showAuth && <div className="border-t border-line pt-3">{auth}</div>}
          </div>
        </div>
      )}
    </header>
  );
}
