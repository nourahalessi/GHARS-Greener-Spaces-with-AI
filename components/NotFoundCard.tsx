// بطاقة «الصفحة غير موجودة» المشتركة بين صفحتي 404 (العامة، وصفحات المشاريع)، بنص وزر يحدّدهما المستدعي.
import Link from "next/link";
import Image from "next/image";
import { SearchX } from "lucide-react";

export default function NotFoundCard({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="page">
      <div className="card dots mx-auto max-w-md px-8 py-12 text-center">
        <div className="relative mx-auto mb-6 h-48 w-36">
          <div className="arch relative h-full w-full overflow-hidden bg-sand">
            <Image src="/images/cta/seedling-hand.webp" alt="" fill sizes="144px" className="object-cover" />
          </div>
          <span className="absolute -bottom-3 left-1/2 grid h-11 w-11 -translate-x-1/2 place-items-center rounded-full border-4 border-white bg-forest">
            <SearchX className="h-5 w-5 text-sprout" aria-hidden />
          </span>
        </div>
        <h1 className="mb-2 font-display text-h2 font-bold text-forest">الصفحة غير موجودة</h1>
        <p className="mb-8 text-muted">{text}</p>
        <Link href={href} className="btn-primary">
          {cta}
        </Link>
      </div>
    </div>
  );
}
