/**
 * صفحة مصادر الصور (/credits): اسم مصوّر كل صورة فوتوغرافية في المنصة ورابط مصدرها.
 * دورها في المنصة: جزء من البنية العامة، لنسبة الصور إلى أصحابها.
 * الفكرة: تُبنى البطاقات من قائمة واحدة، فتبقى مطابقة للصور المستخدمة فعلًا في الصفحات.
 * مرتبطة بـ: lib/image-credits.ts (قائمة الصور ومصادرها)، و components/ui.tsx (رأس الصفحة).
 */
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { PageTitle } from "@/components/ui";
import { IMAGE_CREDITS, SOURCE_URLS } from "@/lib/image-credits";

export const metadata = { title: "مصادر الصور | غرس" };

/** صفحة حقوق الصور: تُبنى من lib/image-credits.ts فتبقى متطابقة مع الصور المستخدمة */
export default function CreditsPage() {
  const credits = Object.entries(IMAGE_CREDITS);
  return (
    <div className="page">
      <PageTitle
        image={IMAGE_CREDITS.hero.src}
        title="مصادر الصور"
        subtitle="الصور الفوتوغرافية في غرس منشورة على Unsplash وPexels، وهذه أسماء مصوّريها."
      />
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {credits.map(([key, c]) => (
          <li key={key} className="card flex flex-col overflow-hidden p-0">
            <div className="relative h-48 bg-tint">
              <Image
                src={c.src}
                alt=""
                fill
                sizes="(min-width: 1024px) 350px, (min-width: 640px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col gap-2 p-5">
              <h2 className="font-display text-h4 font-bold text-forest">
                تصوير{" "}
                <span lang="en" dir="ltr">
                  {c.photographer}
                </span>
              </h2>
              <p className="text-sm text-muted">{c.usage}</p>
              <a
                href={SOURCE_URLS[c.source]}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto inline-flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-forest underline underline-offset-4 hover:text-leaf-ink"
              >
                المصدر:{" "}
                <span lang="en" dir="ltr">
                  {c.source}
                </span>
                <ExternalLink className="h-4 w-4" aria-hidden />
                <span className="sr-only">(يفتح في نافذة جديدة)</span>
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
