"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, Search, Trash2 } from "lucide-react";
import { Button, Card, fieldClass } from "@/components/ui";
import { deleteJob, toast, useJobs } from "@/lib/client-store";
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
            <Card key={j.id} className="group flex flex-col p-6 md:p-7 transition hover:-translate-y-1">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#fff1e8] text-brand">
                  <FileText className="h-6 w-6" />
                </span>
                <button onClick={() => remove(j.id)} className="cursor-pointer p-1 text-[#cdc6c1] hover:text-[#e0405f]" title="삭제">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <h3 className="mt-5 line-clamp-2 text-lg font-extrabold">{j.title}</h3>
              <p className="mt-1 text-xs text-mute">
                {formatDate(j.createdAt)} · {j.author}
              </p>
              <p className="mt-4 line-clamp-2 text-sm text-[#57524f]">{j.items.map((i) => i.label).join(", ")}</p>
              <div className="mt-auto flex items-end justify-between pt-6">
                <div>
                  <p className="text-xs text-mute">
                    {j.items.length}개 품목 · {j.items.reduce((s, i) => s + i.quantity, 0).toLocaleString()}대
                  </p>
                  <p className="text-xl font-extrabold text-brand">{won(j.total)}</p>
                </div>
                <Link href={`/history/${j.id}`} className="inline-flex items-center gap-1 text-sm font-bold text-brand">
                  열기 <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </Link>
              </div>
            </Card>
          ))}
          {filtered.length === 0 && <p className="text-sub">검색 결과가 없어요.</p>}
        </div>
      )}
    </>
  );
}
