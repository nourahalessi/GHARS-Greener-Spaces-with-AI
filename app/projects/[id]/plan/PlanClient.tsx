/**
 * واجهة خطة الغرس: طلب اقتراحات النباتات، واختيارها، وحفظها في الخطة.
 * دورها في المنصة: الوظيفة الثانية (المستشار الزراعي).
 * الفكرة: يرسل معرّف المشروع إلى /api/recommend فيعرض من 3 إلى 5 نباتات مع سبب كل اختيار،
 * ثم يرسل النباتات المختارة إلى /api/plan لتُحفظ، مع رسائل نجاح وخطأ عربية.
 * مرتبطة بـ: app/api/recommend/route.ts، و app/api/plan/route.ts.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Recommendation } from "@/lib/types";
import { postJson } from "@/lib/upload";
import { MSG } from "@/lib/validation";
import { AiLoading, Alert, Spinner } from "@/components/ui";
import PlantCard from "@/components/PlantCard";
import { BookmarkCheck, RefreshCw, TrendingUp } from "lucide-react";

interface RecResponse {
  recommendations?: Recommendation[];
  fallback?: boolean;
  message?: string | null;
  error?: string;
}

export default function PlanClient({
  projectId,
  savedPlan,
}: {
  projectId: string;
  savedPlan: Recommendation[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"saved" | "suggest">(savedPlan.length ? "saved" : "suggest");
  const [recs, setRecs] = useState<Recommendation[] | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setInfo(null);
    setSuccess(null);
    const { ok, data } = await postJson<RecResponse>("/api/recommend", { projectId });
    setLoading(false);
    if (!ok) {
      setError(data.error ?? "عذرًا، لم نتمكن من جلب الاقتراحات الآن. أعد المحاولة بعد قليل.");
      return;
    }
    const list = data.recommendations ?? [];
    setRecs(list);
    setSelected(new Set(list.map((r) => r.plant.id)));
    setInfo(data.message ?? null);
  }, [projectId]);

  useEffect(() => {
    if (mode === "suggest" && recs === null) void load();
  }, [mode, recs, load]);

  function toggle(id: number) {
    setSuccess(null);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function save() {
    setError(null);
    setSuccess(null);
    if (!recs || selected.size === 0) {
      setError(MSG.plansEmpty);
      return;
    }
    setSaving(true);
    const plants = recs
      .filter((r) => selected.has(r.plant.id))
      .map((r) => ({ id: r.plant.id, reason: r.reason }));
    const { ok, data } = await postJson<{ message?: string; error?: string }>("/api/plan", {
      projectId,
      plants,
    });
    setSaving(false);
    if (!ok) {
      setError(data.error ?? "تعذّر حفظ الخطة، أعد المحاولة");
      return;
    }
    setSuccess(data.message ?? "تم حفظ خطة الغرس بنجاح.");
    router.refresh();
  }

  if (mode === "saved") {
    return (
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-h3 font-bold text-forest">خطتك المحفوظة ({savedPlan.length})</h2>
          <button
            type="button"
            className="btn-secondary px-5 py-2 text-sm"
            onClick={() => setMode("suggest")}
          >
            <RefreshCw className="h-4 w-4 text-leaf" aria-hidden />
            اقترح من جديد
          </button>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {savedPlan.map((r, i) => (
            <PlantCard key={r.plant.id} plant={r.plant} reason={r.reason} rank={i + 1} />
          ))}
        </div>
        <Link href={`/projects/${projectId}/growth`} className="btn-primary">
          <TrendingUp className="h-4 w-4" aria-hidden />
          انتقل إلى متابعة النمو
        </Link>
      </section>
    );
  }

  if (loading) return <AiLoading text="يختار المستشار الزراعي أنسب النباتات لمساحتك…" />;

  return (
    <section className="space-y-6">
      {error && (
        <Alert
          tone="error"
          action={
            <button
              type="button"
              className="inline-flex min-h-11 items-center px-2 text-sm font-medium underline"
              onClick={load}
            >
              أعد المحاولة
            </button>
          }
        >
          {error}
        </Alert>
      )}
      {info && <Alert tone="info">{info}</Alert>}

      {recs && recs.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-h3 font-bold text-forest">النباتات المقترحة ({recs.length})</h2>
            <p className="text-sm text-muted">اختر ما تريد حفظه في خطتك.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {recs.map((r, i) => {
              const on = selected.has(r.plant.id);
              return (
                <PlantCard
                  key={r.plant.id}
                  plant={r.plant}
                  reason={r.reason}
                  rank={i + 1}
                  selected={on}
                  action={
                    <label
                      className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition ${
                        on
                          ? "bg-forest text-white"
                          : "bg-white text-forest ring-1 ring-field hover:ring-forest"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="h-5 w-5 accent-[#c6e8b0]"
                        checked={on}
                        onChange={() => toggle(r.plant.id)}
                      />
                      {on ? "مضاف إلى الخطة" : "أضف إلى الخطة"}
                    </label>
                  }
                />
              );
            })}
          </div>

          {success && (
            <Alert
              tone="success"
              action={
                <Link
                  href={`/projects/${projectId}/growth`}
                  className="inline-flex min-h-11 items-center px-2 text-sm font-medium underline"
                >
                  ابدأ متابعة النمو
                </Link>
              }
            >
              {success}
            </Alert>
          )}

          <div className="sticky bottom-4 z-10 flex flex-wrap gap-3 rounded-3xl border sm:rounded-full border-line bg-white/90 p-2 shadow-[0_18px_40px_-20px_rgb(6_43_32/0.45)] backdrop-blur-xl sm:w-fit">
            <button type="button" className="btn-primary" onClick={save} disabled={saving}>
              {saving ? (
                <Spinner label="جارٍ الحفظ…" />
              ) : (
                <>
                  <BookmarkCheck className="h-4 w-4" aria-hidden />
                  احفظ في خطة الغرس ({selected.size})
                </>
              )}
            </button>
            {savedPlan.length > 0 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setMode("saved");
                  router.refresh();
                }}
              >
                عرض الخطة المحفوظة
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
