"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, LayoutDashboard, Search, Trash2 } from "lucide-react";
import { Button, Card, fieldClass } from "@/components/ui";
import { findModel } from "@/data/models";
import { deleteJob, toast, useJobs, type Job } from "@/lib/client-store";
import { cn, formatDate, won } from "@/lib/utils";

export default function HistoryPage() {
  const loaded = useJobs();
  const jobs = loaded ?? [];
  const [q, setQ] = useState("");

  const filtered = jobs.filter((j) => [j.title, ...j.items.map((i) => i.label)].join(" ").toLowerCase().includes(q.toLowerCase()));

  const remove = (id: string) => {
    if (!confirm("이 보고서를 삭제할까요?")) return;
    deleteJob(id);
    toast("삭제했습니다");
  };

  return (
    <>
      <section className="mt-2 flex flex-wrap items-end justify-between gap-4 md:mt-6 md:gap-6">
        <div>
          <h1 className="text-[28px] font-extrabold md:text-[36px] tracking-[-0.03em]">이전 작업</h1>
          <p className="mt-2 text-sm text-sub md:text-base">저장한 시세 보고서를 다시 보고 PDF로 내보낼 수 있어요.</p>
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
          <input className={cn(fieldClass, "bg-white pl-11")} placeholder="보고서 제목, 모델명 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </section>

      {loaded === undefined ? null : jobs.length === 0 ? (
        <div className="mt-6 grid min-h-[300px] px-6 md:mt-10 md:min-h-[360px] place-items-center rounded-3xl border border-line bg-white text-center">
          <div>
            <FileText className="mx-auto h-12 w-12 text-sub" />
            <p className="mt-5 text-xl font-extrabold">아직 저장한 보고서가 없어요</p>
            <p className="mt-2 text-sub">시세를 조회하고 보고서에 담아 저장해 보세요.</p>
            <Link href="/search">
              <Button className="mt-6">
                시세 검색하러 가기 <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:mt-10 md:grid-cols-3 md:gap-5">
          {filtered.map((j) => (
            <Card key={j.id} className="flex flex-col p-6 md:p-7">
              {/* 제품명 */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-mute">
                    {formatDate(j.createdAt)} · {j.author}
                  </p>
                  <h3 className="mt-1.5 line-clamp-2 text-xl font-extrabold tracking-tight">{productName(j)}</h3>
                  <p className="mt-1 truncate text-sm text-sub" title={summary(j)}>
                    {summary(j)}
                  </p>
                </div>
                <button onClick={() => remove(j.id)} className="shrink-0 cursor-pointer p-1 text-[#cdc6c1] hover:text-[#e0405f]" title="삭제">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 flex items-end justify-between rounded-2xl bg-field px-4 py-3">
                <span className="text-xs text-mute">
                  예상 매입가 · {j.items.reduce((s, i) => s + i.quantity, 0).toLocaleString()}대
                </span>
                <span className="text-xl font-extrabold text-brand">{won(j.total)}</span>
              </div>

              {/* 대시보드 · 보고서 */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <OpenBox href={dashboardHref(j)} icon={<LayoutDashboard className="h-5 w-5" />} label="대시보드" desc="시세 화면" />
                <OpenBox href="/report" icon={<FileText className="h-5 w-5" />} label="보고서" desc="PDF 문서" />
              </div>
            </Card>
          ))}
          {filtered.length === 0 && <p className="text-sub">검색 결과가 없어요.</p>}
        </div>
      )}
    </>
  );
}

/** 제품명: "삼성 갤럭시북3 NT750XFT" */
function productName(j: Job) {
  const i = j.items[0];
  if (!i) return j.title;
  return [i.label, i.modelCode].filter(Boolean).join(" ") + (j.items.length > 1 ? ` 외 ${j.items.length - 1}건` : "");
}

/** 사양 · 등급 등 조건 한 줄 */
function summary(j: Job) {
  const i = j.items[0];
  return i ? [i.spec, ...(i.notes ?? []).filter((n) => !i.spec.includes(n.replace(/^(RAM|저장장치) /, "")))].join(" · ") : "";
}

/** 저장 당시 조건으로 대시보드 열기 (예전 기록은 모델 · 등급 · 수량만으로) */
function dashboardHref(j: Job) {
  if (j.dashboard) return `/dashboard?${j.dashboard}&from=history`;
  const i = j.items[0];
  const option = i && findModel(i.modelId)?.options[0];
  if (!i || !option) return "/search";
  const p = new URLSearchParams({ m: i.modelId, o: option.id, c: i.condition, acc: "111", os: "genuine", q: String(i.quantity) });
  // 사양 변경 메모("RAM 32GB", "저장장치 512GB SSD")도 조건에 다시 넣음
  for (const n of i.notes ?? []) {
    const ram = n.match(/^RAM (\d+)GB$/);
    const sto = n.match(/^저장장치 (\d+)GB (SSD|HDD)$/);
    if (ram) p.set("ram", ram[1]);
    if (sto) p.set("sto", `${sto[1]}${sto[2]}`);
  }
  p.set("from", "history");
  return `/dashboard?${p}`;
}

function OpenBox({ href, icon, label, desc }: { href: string; icon: React.ReactNode; label: string; desc: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold">{label}</span>
        <span className="block truncate text-[11px] text-mute">{desc}</span>
      </span>
    </Link>
  );
}
