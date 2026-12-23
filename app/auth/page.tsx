/**
 * صفحة الدخول والتسجيل (/auth).
 * دورها في المنصة: البنية العامة، فهي باب الوصول إلى «مشاريعي» والمحلّل البيئي المحميين.
 * الفكرة: صورة بعرض الصفحة تمتد تحت الترويسة الشفافة، فوقها طبقة داكنة محايدة،
 * ثم بطاقة زجاجية شفافة في المنتصف فيها نموذج الدخول والتسجيل.
 * مرتبطة بـ: app/auth/AuthForm.tsx (النموذج)، و components/HeaderShell.tsx (شفافية الترويسة).
 */
import { Suspense } from "react";
import Image from "next/image";
import { IMAGE_CREDITS } from "@/lib/image-credits";
import AuthForm from "./AuthForm";

export const metadata = { title: "الدخول / التسجيل | غرس" };

/**
 * الصورة تمتد تحت الترويسة الشفافة (-mt-20 = ارتفاع الترويسة) وتملأ ارتفاع الشاشة،
 * وفوقها طبقة داكنة محايدة لرفع تباين النص الأبيض. الصورة زخرفية (alt="").
 */
export default function AuthPage() {
  return (
    <section className="on-dark relative -mt-20 flex min-h-dvh items-center justify-center overflow-hidden px-4 pb-10 pt-24 sm:px-6">
      <Image src={IMAGE_CREDITS.hero.src} alt="" fill priority sizes="100vw" className="object-cover" />
      {/*
        طبقة سوداء محايدة 45%: الصورة فاتحة، وبأقل من ذلك ينزل تباين النص الأبيض فوق الزجاج الشفاف
        عن 4.5:1 حتى مع ظل النص (قيس فوق أفتح جزء من الصورة على 375 و1024 و1280 و1440px)
      */}
      <div className="absolute inset-0 bg-black/45" aria-hidden />
      {/* تدرّج علوي تحت الترويسة الشفافة، كما في بطل الرئيسية، لتبقى روابطها البيضاء مقروءة */}
      <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-deep/90 to-transparent" aria-hidden />
      <div className="relative w-full max-w-[960px]">
        <Suspense>
          <AuthForm />
        </Suspense>
      </div>
    </section>
  );
}
