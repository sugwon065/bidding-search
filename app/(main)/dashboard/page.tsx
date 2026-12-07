"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText, History, PencilLine, Search, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui";
import { PriceChart } from "@/components/price-chart";
import { findModel, optionSummary } from "@/data/models";
import { LookupProgress, withLookupDelay } from "@/components/lookup-progress";
import { SOURCE_KEYS, SOURCE_META, conditionLabel, type PriceResult, type SourceKey } from "@/lib/pricing";
import { paramsToQuery, queryToParams } from "@/lib/query";
import type { JobItem } from "@/lib/client-store";
import { ReportBuilder } from "@/components/report-builder";
import { cn, won } from "@/lib/utils";

export default function DashboardPage() {
  const params = useSearchParams();
  const query = useMemo(() => paramsToQuery(params), [params]);
  const key = query ? queryToParams(query) : "";
  const [state, setState] = useState<{ key: string; data?: PriceResult; error?: string }>({ key: "" });

  useEffect(() => {
    if (!query) return;
    let alive = true;
    withLookupDelay(
      fetch("/api/price", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(query) }).then(async (r) => ({
        ok: r.ok,
        body: await r.json(),
      })),
    ).then(({ ok, body }) => alive && setState(ok ? { key, data: body as PriceResult } : { key, error: body.error ?? "조회에 실패했습니다" }));
    return () => {
      alive = false;
    };
  }, [key, query]);

  if (!query)
    return (
      <Empty>
        조회 조건이 없어요.{" "}
        <Link href="/search" className="font-bold text-[#f26f30]">
          시세 검색으로 →
        </Link>
      </Empty>
    );
  if (state.key !== key) {
    const m = findModel(query.modelId);
    return <LookupProgress key={key} title={m ? `${m.brand} ${m.name} ${m.modelCode}` : undefined} />;
  }
  if (state.error || !state.data) return <Empty>{state.error}</Empty>;

  return <Dashboard result={state.data} paramsKey={key} />;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="mt-32 text-center text-sub">{children}</div>;
}

/* ================================================================
 * 한 화면 배치 (1440×900 기준, 스크롤 없음)
 *  ┌ 예상 단가 │ 사양 시트 ┬──── 출처별 시세 ────────────────┐  (5)
 *  ├──── 6개월 추이 ───────┼──────── 최근 거래 이력 ────────┤  (5)
 *          4                              6
 * ================================================================ */

function Dashboard({ result, paramsKey }: { result: PriceResult; paramsKey: string }) {
  const { model, option, query, primary } = result;
  const specText = optionSummary({ ...option, ramGB: query.ramGB ?? option.ramGB, storage: query.storage ?? option.storage });
  const [building, setBuilding] = useState(false);

  // 지금 보고 있는 시세 한 건 → 보고서 항목
  const item: JobItem = {
      modelId: model.id,
      label: `${model.brand} ${model.name}`,
      category: model.category,
      spec: specText,
      modelCode: model.modelCode,
      condition: query.condition,
      notes: result.notes,
      quantity: query.quantity,
      primary,
      unit: result.unit,
      low: result.low,
      high: result.high,
      total: result.total,
  };

  return (
    // 캔버스(1600×900) 남은 높이를 그대로 채움
    <div className="flex h-full flex-col">
      {/* ---------- 상단 줄: 경로 + 버튼 (모델 정보는 예상 매입 단가 카드 안으로) ---------- */}
      <section className="flex items-center justify-between gap-6">
        <div className="flex items-center gap-2 text-sm text-sub">
          <Link href="/search" className="inline-flex items-center gap-1 font-semibold hover:text-brand">
            <ArrowLeft className="h-4 w-4" /> 시세 검색
          </Link>
          <span>/</span>
          <span>
            {model.category} · {model.year}년 출시
          </span>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link href={`/search?${paramsKey}`}>
            <Button variant="ghost" className="px-4 py-2.5 text-sm">
              <PencilLine className="h-4 w-4" /> 조건 수정
            </Button>
          </Link>
          <Link href="/search">
            <Button variant="ghost" className="px-4 py-2.5 text-sm">
              <Search className="h-4 w-4" /> 새 검색
            </Button>
          </Link>
          <Button className="px-4 py-2.5 text-sm" onClick={() => setBuilding(true)}>
            <FileText className="h-4 w-4" /> 보고서
          </Button>
        </div>
      </section>

      {/* ---------- 본문 그리드: 좌 4 : 우 6, 상 5 : 하 5 ---------- */}
      <div className="mt-5 grid min-h-0 flex-1 grid-cols-[minmax(0,4fr)_minmax(0,6fr)] grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
        {/* 좌상단: 예상 매입 단가 + 사양 시트 */}
        <div className="grid min-h-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
          <div className="bg-brand-gradient relative flex min-h-0 flex-col overflow-hidden rounded-3xl p-5 text-white shadow-float">
            <span className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10" />
            <p className="text-sm font-semibold text-[#ffe7d9]">예상 매입 단가</p>
            <p className="mt-1.5 text-[30px] font-extrabold leading-none tracking-tight">{won(result.unit)}</p>
            <p className="mt-2 text-xs text-[#ffe7d9]">
              × {query.quantity.toLocaleString()}대 = <b className="text-sm text-white">{won(result.total)}</b>
            </p>

            {/* 무엇의 시세인가 */}
            <dl className="mt-3 space-y-1 border-t border-white/20 pt-3 text-[13px]">
              {(
                [
                  ["모델명", `${model.brand} ${model.name}`],
                  ["모델코드", model.modelCode],
                  ["등급", conditionLabel(query.condition)],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[56px_1fr] items-baseline gap-2">
                  <dt className="text-[11px] font-semibold text-[#ffd2b8]">{k}</dt>
                  <dd className="line-clamp-2 break-keep font-bold leading-snug" title={v}>
                    {v}
                  </dd>
                </div>
              ))}
            </dl>

            {/* 어떤 시세로 계산했나 */}
            <div className="mt-auto shrink-0 rounded-2xl bg-white/14 p-3">
              <p className="text-[11px] font-semibold text-[#ffd2b8]">시세 계산 기준</p>
              <p className="mt-1 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-extrabold">
                  <span className="h-2 w-2 rounded-full ring-2 ring-white" style={{ background: SOURCE_META[primary].color }} />
                  {SOURCE_META[primary].label}
                  {primary === "company" && <span className="text-[11px] font-semibold text-[#ffd2b8]">최근 월</span>}
                </span>
                <b className="text-[13px]">{won(result.base)}</b>
              </p>
              <p className="mt-1.5 text-[11px] leading-4 text-[#ffe3d2]">
                {result.adjustments.length === 0
                  ? "보정 없음 · 기준가 그대로"
                  : `보정 ${result.adjustments.length}건: ${result.adjustments.map((x) => x.label).join(", ")}`}
              </p>
            </div>
          </div>
          <Card className="flex flex-col">
            <Title title="사양 시트" />
            {/* 한 줄 고정: 넘치는 값은 … 로 줄이고 마우스를 올리면 전체 표시. 행 높이는 카드 높이에 맞춰 나눔 */}
            <dl className="flex min-h-0 flex-1 flex-col divide-y divide-line overflow-hidden text-[13px]">
              {result.specRows.map((r) => {
                const full = r.changed ? `${r.base} → ${r.actual}` : r.base;
                return (
                  <div key={r.label} className="flex min-h-0 flex-1 items-center gap-2 whitespace-nowrap" title={`${r.label}: ${full}`}>
                    <dt className="w-[68px] shrink-0 text-[12px] text-mute">{r.label}</dt>
                    <dd className="min-w-0 flex-1 truncate font-semibold">
                      {r.changed ? (
                        // 바뀐 값만 표시 (원래 값은 마우스를 올리면 보임)
                        <span className="rounded bg-[#fff4e0] px-1 py-0.5 text-[#c77700]">{r.actual}</span>
                      ) : (
                        // CPU 상세 (i5 · 13세대 · U) 같은 괄호 설명은 생략
                        r.base.replace(/\s*\(.*\)$/, "")
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </Card>
        </div>

        {/* 우상단: 출처별 시세 */}
        <Card className="flex flex-col">
          <Title title="출처별 시세" right={<span className="text-[11px] text-mute">최저 · 중앙 · 최고 (같은 눈금) · 회사 → 웹 순 기준가</span>} />
          <Sources result={result} />
        </Card>

        {/* 좌하단: 6개월 추이 */}
        <Card className="flex flex-col">
          <Title
            title="최근 6개월 시세 추이"
            right={
              result.change !== undefined ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
                    result.change >= 0 ? "bg-[#1fbf7a]/12 text-[#18a869]" : "bg-[#ef5b7a]/12 text-[#e0405f]",
                  )}
                >
                  {result.change >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  전월 대비 {result.change >= 0 ? "+" : ""}
                  {result.change.toFixed(1)}%
                </span>
              ) : (
                <span className="text-xs text-mute">추정 추이 (참고용)</span>
              )
            }
          />
          <div className="min-h-0 flex-1">
            <PriceChart data={result.trend} height="100%" />
          </div>
        </Card>

        {/* 우하단: 최근 거래 이력 */}
        <Card className="flex flex-col">
          <Title
            title="최근 거래 이력"
            right={<span className="text-xs text-mute">{result.history.length ? `사내 거래 ${result.history.length}건 · 같은 사양 옵션` : ""}</span>}
          />
          <TradeTable result={result} />
        </Card>
      </div>

      {building && <ReportBuilder item={item} title={`${model.brand} ${model.name} ${model.modelCode} 시세 보고서`} to="/report" />}
    </div>
  );
}

/* ---------- 조각들 ---------- */

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("min-h-0 overflow-hidden rounded-3xl bg-white p-5 text-ink shadow-float", className)}>{children}</div>;
}

function Title({ title, right, icon }: { title: string; right?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
      <h3 className="flex items-center gap-1.5 text-[15px] font-extrabold">
        {icon}
        {title}
      </h3>
      {right}
    </div>
  );
}

function SourceBadge({ k, solid }: { k: SourceKey; solid?: boolean }) {
  const m = SOURCE_META[k];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold"
      style={solid ? { background: m.color, color: "#fff" } : { background: `${m.color}1f`, color: m.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: solid ? "#fff" : m.color }} />
      {m.label}
    </span>
  );
}

function Sources({ result }: { result: PriceResult }) {
  const { model, sources, primary } = result;
  const q = encodeURIComponent(model.modelCode);
  // 웹 시세 근거: 중고 매물(번개장터·중고나라) + 신품가 참고(다나와)
  const links = [
    { label: "번개장터", href: `https://m.bunjang.co.kr/search/products?q=${q}` },
    { label: "중고나라", href: `https://web.joongna.com/search/${q}` },
    { label: "다나와 신품", href: `https://search.danawa.com/dsearch.php?query=${q}` },
  ];
  // 세 출처를 같은 눈금 위에 그려서 서로 비교되게 함
  const all = SOURCE_KEYS.flatMap((k) => (sources[k] ? [sources[k]!.low, sources[k]!.high] : []));
  const min = Math.min(...all);
  const max = Math.max(...all);
  const pos = (v: number) => (max === min ? 50 : ((v - min) / (max - min)) * 100);

  return (
    <div className="grid min-h-0 flex-1 grid-cols-2 gap-3">
      {SOURCE_KEYS.map((k, i) => {
        const s = sources[k];
        const isPrimary = k === primary;
        const color = SOURCE_META[k].color;
        return (
          <div
            key={k}
            className={cn("flex min-h-0 flex-col rounded-2xl border-2 p-3.5", !isPrimary && "border-line", !s && "opacity-55")}
            style={isPrimary ? { borderColor: color } : undefined}
          >
            <div className="flex items-center justify-between">
              <SourceBadge k={k} />
              <span className="text-[11px] font-bold text-mute">{isPrimary ? "기준가" : `${i + 1}순위`}</span>
            </div>

            {s ? (
              <>
                {/* 중앙값 크게 */}
                <p className="mt-3 text-[11px] font-semibold text-mute">중앙값</p>
                <p className="text-[22px] font-extrabold leading-tight tracking-tight">{won(s.median)}</p>

                {/* 최저 ─●─ 최고 (세 카드 공통 눈금) */}
                <div className="relative mt-3 h-2 rounded-full bg-field">
                  <span
                    className="absolute inset-y-0 rounded-full opacity-35"
                    style={{ left: `${pos(s.low)}%`, width: `${Math.max(2, pos(s.high) - pos(s.low))}%`, background: color }}
                  />
                  <span
                    className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow"
                    style={{ left: `${pos(s.median)}%`, background: color }}
                  />
                </div>

                <div className="mt-3 grid grid-cols-3 gap-1 text-center">
                  {(
                    [
                      ["최저", s.low],
                      ["중앙", s.median],
                      ["최고", s.high],
                    ] as const
                  ).map(([label, v]) => (
                    <div key={label} className={cn("rounded-lg py-1.5", label === "중앙" ? "bg-[#fff1e8]" : "bg-field")}>
                      <p className="text-[10px] font-semibold text-mute">{label}</p>
                      <p className={cn("whitespace-nowrap px-0.5 text-[12px] font-extrabold tracking-[-0.04em]", v >= 1_000_000 && "text-[11px]", label === "중앙" && "text-brand")}>{won(v)}</p>
                    </div>
                  ))}
                </div>

                {/* 세 카드 모두 같은 위치에 한 줄씩: 보조 정보 → 출처 설명 */}
                <div className="mt-2.5 flex h-5 items-center gap-2 overflow-hidden whitespace-nowrap text-[11px]">
                  {k === "company" && (
                    <span className="text-mute">
                      최근 월 <b className="text-ink">{won(s.value)}</b>
                      {isPrimary && " · 기준가"}
                    </span>
                  )}
                  {k === "web" &&
                    links.map((l) => (
                      <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-brand hover:underline">
                        {l.label}
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    ))}
                </div>
                <p className="mt-auto truncate border-t border-line pt-2 text-[11px] text-mute" title={s.note}>
                  {s.note}
                </p>
              </>
            ) : (
              <p className="mt-3 grid flex-1 place-items-center rounded-xl bg-field text-xs text-mute">{k === "company" ? "사내 거래 이력 없음" : "웹 매물 없음"}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TradeTable({ result }: { result: PriceResult }) {
  if (result.history.length === 0)
    return (
      <div className="grid flex-1 place-items-center rounded-2xl bg-field text-center text-sm text-mute">
        <div>
          <History className="mx-auto mb-2 h-6 w-6" />
          이 옵션은 사내 거래 이력이 없어요
          <p className="mt-1 text-xs">{SOURCE_META[result.primary].label} 기준으로 산출했어요</p>
        </div>
      </div>
    );

  const avg = result.history.reduce((s, t) => s + t.unit, 0) / result.history.length;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-hidden">
        {/* 행 높이를 카드 높이에 맞춰 나눔 (스크롤 없음) */}
        <table className="h-full w-full whitespace-nowrap text-[13px]">
          <thead>
            <tr className="h-7 border-b border-line text-left text-[11px] text-mute">
              <th className="pb-1.5 font-semibold">거래일</th>
              <th className="pb-1.5 font-semibold">건명</th>
              <th className="pb-1.5 font-semibold">등급</th>
              <th className="pb-1.5 text-right font-semibold">수량</th>
              <th className="pb-1.5 text-right font-semibold">매입 단가</th>
            </tr>
          </thead>
          <tbody>
            {result.history.map((t) => (
              <tr key={t.date} className="border-b border-line/70">
                <td className="py-0 text-mute">{t.date}</td>
                <td className="py-0 font-semibold">{t.title}</td>
                <td className="py-0">{conditionLabel(t.condition)}</td>
                <td className="py-0 text-right">{t.quantity}대</td>
                <td className="py-0 text-right font-bold">{won(t.unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex shrink-0 items-center justify-between rounded-xl bg-field px-3.5 py-2 text-xs">
        <span className="text-mute">최근 {result.history.length}건 평균 매입 단가</span>
        <span className="font-extrabold">{won(Math.round(avg / 1000) * 1000)}</span>
      </div>
    </div>
  );
}

