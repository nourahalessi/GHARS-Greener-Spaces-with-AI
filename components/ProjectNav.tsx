// تبويبا صفحة المشروع: خطة الغرس (المستشار الزراعي) والمتابعة (راصد النمو).
import Link from "next/link";
import { Sprout, TrendingUp } from "lucide-react";

/** تبويبا صفحة المشروع: خطة الغرس / المتابعة */
export default function ProjectNav({ id, active }: { id: string; active: "plan" | "growth" }) {
  const cls = (on: boolean) =>
    // min-h-11 مساحة ضغط 44px، والتبويب الحالي بخط عريض و aria-current (لا باللون وحده)
    `flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm transition ${
      on
        ? "bg-forest font-bold text-white shadow-sm [&>svg]:text-sprout"
        : "font-medium text-ink hover:bg-tint hover:text-forest"
    }`;
  return (
    <nav
      aria-label="أقسام المشروع"
      className="mb-8 flex max-w-md gap-1 rounded-full border border-line bg-white p-2"
    >
      <Link
        href={`/projects/${id}/plan`}
        className={cls(active === "plan")}
        aria-current={active === "plan" ? "page" : undefined}
      >
        <Sprout className="h-4 w-4 text-leaf" aria-hidden />
        خطة الغرس
      </Link>
      <Link
        href={`/projects/${id}/growth`}
        className={cls(active === "growth")}
        aria-current={active === "growth" ? "page" : undefined}
      >
        <TrendingUp className="h-4 w-4 text-leaf" aria-hidden />
        المتابعة
      </Link>
    </nav>
  );
}
