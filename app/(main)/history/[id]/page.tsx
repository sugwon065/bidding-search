"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { Logo } from "@/components/brand";
import { Button, Card } from "@/components/ui";
import { useJobs } from "@/lib/client-store";
import { SOURCE_KEYS, conditionLabel, sourceMeta } from "@/lib/pricing";
import { formatDate, won } from "@/lib/utils";

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const jobs = useJobs();
  if (jobs === undefined) return null;
  const job = jobs.find((j) => j.id === id) ?? null;

  if (job === null)
    return (
      <div className="mt-20 text-center">
        <p className="text-xl font-extrabold">보고서를 찾을 수 없어요</p>
        <Link href="/history" className="mt-4 inline-block font-bold text-[#f26f30]">← 이전 작업으로</Link>
      </div>
    );

  const qty = job.items.reduce((s, i) => s + i.quantity, 0);
  const bySource = [...new Set<string>([...SOURCE_KEYS, ...job.items.map((i) => i.primary)])].map((k) => ({ k, n: job.items.filter((i) => i.primary === k).length }));

  return (
    <>
      <div className="no-print mt-2 flex items-center justify-between md:mt-6">
        <Link href="/history" className="inline-flex items-center gap-2 font-semibold text-sub hover:text-brand">
          <ArrowLeft className="h-4 w-4" /> 이전 작업
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="h-5 w-5" /> 인쇄 / PDF 저장
        </Button>
      </div>

      <Card className="print-plain mx-auto mt-5 md:mt-8 max-w-[960px] p-5 md:p-14">
        <div className="flex items-start justify-between gap-4 border-b-2 border-ink pb-6 md:pb-8">
          <div>
            <p className="text-sm font-bold text-brand">IT 자산 시세 보고서</p>
            <h1 className="mt-2 text-2xl font-extrabold md:text-3xl tracking-tight">{job.title}</h1>
            <p className="mt-3 text-sm text-mute">
              작성일 {formatDate(job.createdAt)} · 작성자 {job.author} · 문서번호 AP-{job.id.toUpperCase()}
            </p>
          </div>
          <div className="hidden md:block print:block">
            <Logo size={32} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 md:mt-8 md:grid-cols-3 md:gap-4 print:grid-cols-3">
          <Summary label="총 예상 매입가" value={won(job.total)} accent />
          <Summary label="품목 / 수량" value={`${job.items.length}종 · ${qty.toLocaleString()}대`} />
          <Summary label="시세 출처" value={bySource.filter((s) => s.n).map((s) => `${sourceMeta(s.k).label} ${s.n}`).join(" · ")} />
        </div>

        <div className="-mx-5 mt-8 overflow-x-auto px-5 md:mx-0 md:mt-10 md:px-0">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-ink text-left text-xs text-mute">
              <th className="pb-3 font-semibold">No</th>
              <th className="pb-3 font-semibold">모델 / 사양</th>
              <th className="pb-3 font-semibold">상태</th>
              <th className="pb-3 font-semibold">출처</th>
              <th className="pb-3 text-right font-semibold">단가 (범위)</th>
              <th className="pb-3 text-right font-semibold">수량</th>
              <th className="pb-3 text-right font-semibold">합계</th>
            </tr>
          </thead>
          <tbody>
            {job.items.map((it, i) => (
              <tr key={i} className="border-b border-line align-top">
                <td className="py-4 text-mute">{i + 1}</td>
                <td className="py-4">
                  <p className="font-bold">{it.label}</p>
                  <p className="text-xs text-mute">
                    {it.category} · {it.modelCode ? `${it.modelCode} · ` : ""}
                    {it.spec}
                  </p>
                </td>
                <td className="py-4">
                  {conditionLabel(it.condition)}
                  {it.notes
                    ?.filter((n) => n !== conditionLabel(it.condition))
                    .map((n) => (
                      <span key={n} className="block text-xs text-mute">
                        {n}
                      </span>
                    ))}
                </td>
                <td className="py-4 font-semibold" style={{ color: sourceMeta(it.primary).color }}>
                  {sourceMeta(it.primary).label}
                </td>
                <td className="py-4 text-right">
                  <p className="font-semibold">{won(it.unit)}</p>
                  <p className="text-xs text-mute">
                    {won(it.low)} ~ {won(it.high)}
                  </p>
                </td>
                <td className="py-4 text-right">{it.quantity.toLocaleString()}</td>
                <td className="py-4 text-right font-bold">{won(it.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={6} className="pt-5 text-right font-bold">총계</td>
              <td className="pt-5 text-right text-xl font-extrabold text-brand">{won(job.total)}</td>
            </tr>
          </tfoot>
        </table>
        </div>

        <div className="mt-8 rounded-2xl bg-field p-5 md:mt-12 md:p-6 text-xs leading-6 text-mute">
          <p className="font-bold text-[#57524f]">산출 기준</p>
          <p>· 1순위 회사 시세(최근 사내 거래) → 2순위 웹 시세(번개장터·중고나라 중고 매물 판매가) 순으로 기준가를 정합니다.</p>
          <p>· 사양 변경(RAM·저장장치 증감액), 상태 등급(1등급 100% · 2등급 92% · 3등급 85% · 4등급 72% · 5등급 50%), 구성품(어댑터·박스·설명서), OS 라이선스(미인증 96% · 없음 92%), 수량(10대↑ 96% · 50대↑ 92% · 100대↑ 88%)을 반영했습니다.</p>
          <p>· 본 금액은 참고용 예상가이며 현장 확인 결과에 따라 달라질 수 있습니다.</p>
        </div>
      </Card>
    </>
  );
}

function Summary({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-line p-5">
      <p className="text-xs font-semibold text-mute">{label}</p>
      <p className={`mt-2 font-extrabold ${accent ? "text-2xl text-brand" : "text-lg"}`}>{value}</p>
    </div>
  );
}
