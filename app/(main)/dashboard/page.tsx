"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Building2, CalendarDays, ChevronRight, CircuitBoard, Cpu, ExternalLink, FileText, Globe, HardDrive, History, MemoryStick, Monitor, PencilLine, Search, ShieldCheck, Tag, TrendingDown, TrendingUp } from "lucide-react";
import Image from "next/image";
import { DetailModal, SummaryTiles } from "@/components/detail-modal";
import { Button } from "@/components/ui";
import { PriceBarChart, type PriceBar } from "@/components/price-chart";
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
  // 이전 작업에서 열 때(from=history)는 조회 진행 화면 없이 바로 보여줌
  const instant = params.get("from") === "history";
  const [state, setState] = useState<{ key: string; data?: PriceResult; error?: string }>({ key: "" });

  useEffect(() => {
    if (!query) return;
    let alive = true;
    const req = fetch("/api/price", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(query) }).then(async (r) => ({
      ok: r.ok,
      body: await r.json(),
    }));
    (instant ? req : withLookupDelay(req)).then(({ ok, body }) => alive && setState(ok ? { key, data: body as PriceResult } : { key, error: body.error ?? "조회에 실패했습니다" }));
    return () => {
      alive = false;
    };
  }, [key, query, instant]);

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
    if (instant) return null;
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
 *  ┌ 예상 단가 │ 사양 시트 ┬─ 회사 시세 ─┐ ┌─ 웹 시세 ─┐  (5)
 *  ├────── 가격 비교 ──────┤             └───────────┤  (5)
 *  │                      └──── 최근 거래 이력 ──────┘     ← 회사 시세 + 거래 이력 = ㄴ자 박스
 *          4                              6
 * ================================================================ */

function Dashboard({ result, paramsKey }: { result: PriceResult; paramsKey: string }) {
  const { model, option, query, primary } = result;
  const specText = optionSummary({ ...option, ramGB: query.ramGB ?? option.ramGB, storage: query.storage ?? option.storage });
  const [building, setBuilding] = useState(false);
  const [tradeDetail, setTradeDetail] = useState(false);
  const [webDetail, setWebDetail] = useState(false);
  const priceBars = toPriceBars(result);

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
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/search" title="시세 검색으로" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-sub shadow-sm transition hover:text-brand">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-[22px] font-extrabold leading-tight tracking-tight">
              {model.brand} {model.name} <span className="text-brand">{model.modelCode}</span>
            </h1>
          </div>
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
      <div className="mt-4 grid min-h-0 flex-1 grid-cols-[minmax(0,4fr)_minmax(0,6fr)] grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
        {/* 좌상단: 예상 매입 단가 + 사양 시트 */}
        <div className="grid min-h-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
          <div className="bg-brand-gradient relative flex min-h-0 flex-col overflow-hidden rounded-3xl p-5 text-white shadow-float">
            <span className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10" />
            <span className="absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-white/[0.06]" />
            <div className="relative flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#ffe7d9]">예상 매입 단가</p>
            </div>
            <p className="relative mt-2 text-[34px] font-extrabold leading-none tracking-tight">{won(result.unit)}</p>

            {/* 단가의 범위 · 총액 · 추세: 남은 높이를 고르게 나눠 채움 */}
            <dl className="relative mt-5 flex min-h-0 flex-1 flex-col divide-y divide-white/20 border-t border-white/25">
              <HeroRow label="매입 범위" value={`${won(result.low)} ~ ${won(result.high)}`} />
              <HeroRow
                label="시세 추세"
                value={
                  result.change === undefined ? (
                    "변동 정보 없음"
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      {result.change < 0 ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                      전월 대비 {result.change > 0 ? "+" : ""}
                      {result.change.toFixed(1)}%
                    </span>
                  )
                }
              />
            </dl>
          </div>
          <Card className="flex flex-col">
            <Title title="사양 시트" />
            {/* 한 줄 고정: 넘치는 값은 … 로 줄이고 마우스를 올리면 전체 표시. 행 높이는 카드 높이에 맞춰 나눔 */}
            <dl className="flex min-h-0 flex-1 flex-col divide-y divide-line overflow-hidden text-[13px]">
              {result.specRows.map((r) => {
                const full = r.changed ? `${r.base} → ${r.actual}` : r.base;
                return (
                  <div key={r.label} className="flex min-h-0 flex-1 items-center gap-2 whitespace-nowrap" title={`${r.label}: ${full}`}>
                    <dt className="flex w-[84px] shrink-0 items-center gap-1.5 text-[12px] text-mute">
                      <SpecIcon label={r.label} />
                      {r.label}
                    </dt>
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

        {/* 좌하단: 가격 비교 막대그래프 */}
        <Card className="flex flex-col">
          <Title
            title="가격 비교"
          />
          <div className="min-h-0 flex-1">
            <PriceBarChart data={priceBars} height="100%" />
          </div>
        </Card>

        {/* 우측: ㄴ자 박스(회사 시세 + 최근 거래 이력) · 웹 시세는 따로 */}
        <div className="col-start-2 row-span-2 row-start-1 grid min-h-0 grid-cols-2 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-4 [filter:drop-shadow(0_0_1px_rgb(60_40_25/0.18))_drop-shadow(0_10px_24px_rgb(120_60_20/0.08))]">
          {/* ㄴ 윗부분: 회사 시세 (아래 거래 이력과 이어짐) */}
          <div className="relative -mb-4 flex min-h-0 flex-col rounded-t-3xl bg-[#ffeee3] p-1 pb-4">
            <div className="flex min-h-0 flex-1 flex-col rounded-[20px] bg-white p-4 text-ink">
              <SourceCard result={result} k="company" />
            </div>
            {/* 안쪽으로 둥근 모서리 (ㄴ자 연결부) */}
            <span aria-hidden className="absolute -right-4 bottom-0 h-4 w-4 bg-[radial-gradient(circle_at_100%_0,transparent_15.5px,#ffeee3_16px)]" />
          </div>

          {/* 웹 시세: 위치 그대로, 별도 박스 */}
          <div className="flex min-h-0 flex-col rounded-3xl bg-[#eceff3] p-1">
            <div className="flex min-h-0 flex-1 flex-col rounded-[20px] bg-white p-4 text-ink">
              <SourceCard result={result} k="web" onDetail={() => setWebDetail(true)} />
            </div>
          </div>

          {/* ㄴ 아랫부분: 최근 거래 이력 */}
          <div className="col-span-2 flex min-h-0 flex-col rounded-b-3xl rounded-tr-3xl bg-[#ffeee3] p-1 pt-0">
            <div className="flex min-h-0 flex-1 flex-col rounded-[20px] bg-white p-4 text-ink">
              <Title
                title="최근 거래 이력"
                right={
                  result.history.length ? (
                    <span className="flex items-center gap-2">
                      <span className="text-xs text-mute">사내 거래 {result.history.length}건 · 같은 사양 옵션</span>
                      <DetailButton onClick={() => setTradeDetail(true)} />
                    </span>
                  ) : null
                }
              />
              <TradeTable result={result} />
            </div>
          </div>
        </div>
      </div>

      {tradeDetail && <TradeDetail result={result} onClose={() => setTradeDetail(false)} />}
      {webDetail && <WebDetail result={result} onClose={() => setWebDetail(false)} />}
      {building && <ReportBuilder item={item} title={`${model.brand} ${model.name} ${model.modelCode} 시세 보고서`} to="/report" dashboard={paramsKey} />}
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

function SourceCard({ result, k, onDetail }: { result: PriceResult; k: SourceKey; onDetail?: () => void }) {
  const { model, sources } = result;
  const q = encodeURIComponent(model.modelCode);
  // 웹 시세 근거: 중고 매물(번개장터·중고나라) + 신품가 참고(다나와)
  const links = [
    { label: "번개장터", href: `https://m.bunjang.co.kr/search/products?q=${q}` },
    { label: "중고나라", href: `https://web.joongna.com/search/${q}` },
    { label: "다나와 신품", href: `https://search.danawa.com/dsearch.php?query=${q}` },
  ];
  // 두 출처를 같은 눈금 위에 그려서 서로 비교되게 함
  const all = SOURCE_KEYS.flatMap((x) => (sources[x] ? [sources[x]!.low, sources[x]!.high] : []));
  const min = Math.min(...all);
  const max = Math.max(...all);
  const pos = (v: number) => (max === min ? 50 : ((v - min) / (max - min)) * 100);

  const s = sources[k];
  const color = SOURCE_META[k].color;

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", !s && "opacity-55")}>
      {/* 제목 한 줄: 출처 이름 (두 카드 같은 형식) */}
      <div className="flex shrink-0 items-center justify-between">
        <h3 className="flex items-center gap-2 text-[15px] font-extrabold">
          <span className="grid h-7 w-7 place-items-center rounded-lg text-white" style={{ background: color }}>
            {k === "company" ? <Building2 className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
          </span>
          {SOURCE_META[k].label}
        </h3>
        {onDetail && <DetailButton onClick={onDetail} />}
      </div>

      {s ? (
        <div className="flex min-h-0 flex-1 flex-col justify-evenly">
          <div>
            <p className="text-[11px] font-semibold text-mute">중앙값</p>
            <p className="text-[26px] font-extrabold leading-tight tracking-tight">{won(s.median)}</p>
          </div>

          {/* 최저 ─●─ 최고 (두 출처 공통 눈금) */}
          <div className="relative h-2 rounded-full bg-field">
            <span
              className="absolute inset-y-0 rounded-full opacity-35"
              style={{ left: `${pos(s.low)}%`, width: `${Math.max(2, pos(s.high) - pos(s.low))}%`, background: color }}
            />
            <span
              className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow"
              style={{ left: `${pos(s.median)}%`, background: color }}
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            {(
              [
                ["최저", s.low],
                ["중앙", s.median],
                ["최고", s.high],
              ] as const
            ).map(([label, v]) => (
              <div key={label} className={cn("rounded-lg py-2", label === "중앙" ? "bg-[#fff1e8]" : "bg-field")}>
                <p className="text-[10px] font-semibold text-mute">{label}</p>
                <p className={cn("whitespace-nowrap px-0.5 text-[13px] font-extrabold tracking-[-0.04em]", v >= 1_000_000 && "text-[12px]", label === "중앙" && "text-brand")}>{won(v)}</p>
              </div>
            ))}
          </div>

          {/* 출처 설명 (+ 웹은 매물 바로가기) */}
          <div className="space-y-2">
            <p className="truncate text-[11px] text-mute" title={s.note}>
              {s.note}
            </p>
            {k === "company" && (
              // 웹 카드의 바로가기 줄과 같은 자리: 회사 시세 근거 요약
              <div className="grid grid-cols-2 gap-1.5">
                {["시세표", "사내 거래 DB"].map((t) => (
                  <span key={t} className="inline-flex h-8 items-center justify-center rounded-lg border border-line bg-field text-xs font-bold text-sub">
                    {t}
                  </span>
                ))}
              </div>
            )}
            {k === "web" && (
              <div className="grid grid-cols-3 gap-1.5">
                {links.map((l) => (
                  <a
                    key={l.label}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-brand/40 bg-brand-soft text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
                  >
                    {l.label}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-3 grid flex-1 place-items-center rounded-xl bg-field text-xs text-mute">{k === "company" ? "사내 거래 이력 없음" : "웹 매물 없음"}</p>
      )}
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
            {result.history.map((t) => {
              const same = t.condition === result.query.condition;
              return (
                <tr key={t.date} className={cn("border-b border-line/70", same && "bg-brand-soft/50")}>
                  <td className="py-0 pl-1 text-mute">{t.date}</td>
                  <td className="py-0 font-semibold">{t.title}</td>
                  <td className="py-0">
                    <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-bold", GRADE_TONE[t.condition] ?? "bg-field text-sub")}>{conditionLabel(t.condition)}</span>
                  </td>
                  <td className="py-0 text-right">{t.quantity}대</td>
                  <td className="py-0 pr-1 text-right font-bold">{won(t.unit)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex shrink-0 items-center justify-between rounded-xl bg-field px-3.5 py-2 text-xs">
        <span className="text-mute">
          최근 {result.history.length}건 평균 매입 단가 <span className="ml-1 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand">같은 등급 강조</span>
        </span>
        <span className="font-extrabold">{won(Math.round(avg / 1000) * 1000)}</span>
      </div>
    </div>
  );
}


/* ---------- 예상 매입 단가 카드 한 줄 ---------- */
function HeroRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center">
      <dt className="text-[11px] font-semibold text-[#ffd2b8]">{label}</dt>
      <dd className="mt-0.5 truncate text-[15px] font-extrabold">{value}</dd>
    </div>
  );
}

/* ---------- 사양 시트 항목 아이콘 ---------- */
const SPEC_ICONS: Record<string, typeof Cpu> = {
  모델코드: Tag,
  출시연도: CalendarDays,
  CPU: Cpu,
  RAM: MemoryStick,
  저장장치: HardDrive,
  GPU: CircuitBoard,
  화면: Monitor,
  "OS 라이선스": ShieldCheck,
};
function SpecIcon({ label }: { label: string }) {
  const Icon = SPEC_ICONS[label] ?? Tag;
  return <Icon className="h-3.5 w-3.5 shrink-0 text-[#c4bdb8]" />;
}

/* ---------- 등급 배지 색 ---------- */
const GRADE_TONE: Record<string, string> = {
  "1": "bg-[#e8f8f0] text-[#18a869]",
  "2": "bg-[#eef3ff] text-[#3d6bd8]",
  "3": "bg-[#fff4e0] text-[#c77700]",
};

/* ---------- 가격 비교 막대 (시연용: 없는 값은 기준가로 적당히 채움) ---------- */
function toPriceBars(r: PriceResult): PriceBar[] {
  const k = (v: number) => Math.round(v / 1000) * 1000;
  const bidAvg = r.history.length ? r.history.reduce((s, t) => s + t.unit, 0) / r.history.length : r.base * 0.93;
  return [
    { label: "출시가", price: k(r.option.launchPrice ?? r.base * 2.4), color: "#d6cfc9" },
    { label: "거래가", price: k(r.sources.company?.value ?? r.base), color: "#f9c4a6" },
    { label: "과거 비딩 거래", price: k(bidAvg), color: "#f7a37a" },
    { label: "중고가", price: k(r.sources.web?.median ?? r.base * 1.05), color: "#8a97a8" },
    { label: "예상 매입단가", price: r.unit, color: "#f26f30" },
  ];
}

/* ---------- 최근 거래 이력 자세히 (팝업) ---------- */
function TradeDetail({ result, onClose }: { result: PriceResult; onClose: () => void }) {
  const { model, option, historyAll: history } = result;
  const units = history.map((t) => t.unit);
  const qty = history.reduce((s, t) => s + t.quantity, 0);
  const amount = history.reduce((s, t) => s + t.unit * t.quantity, 0);
  const k = (v: number) => Math.round(v / 1000) * 1000;
  // 대시보드 표 아래 '최근 N건 평균'과 같은 값(단순 평균)
  const avg = k(units.reduce((x, y) => x + y, 0) / units.length);

  return (
    <DetailModal eyebrow="사내 거래 DB" title="최근 6개월 거래 이력" subtitle={`${model.brand} ${model.name} ${model.modelCode} · ${optionSummary(option)}`} onClose={onClose}>
      <SummaryTiles
        items={[
          ["거래 건수", `${history.length}건`],
          ["총 거래 수량", `${qty.toLocaleString()}대`],
          ["평균 매입 단가", won(avg)],
          ["단가 범위", `${won(Math.min(...units))} ~ ${won(Math.max(...units))}`],
        ]}
      />

        <div className="mt-5 min-h-0 flex-1 overflow-y-auto rounded-xl border border-line">
        <table className="w-full whitespace-nowrap text-[13px]">
          <thead>
            <tr className="sticky top-0 z-10 bg-[#faf7f5] text-left text-[11px] text-mute shadow-[0_1px_0_#ece6e1]">
              <th className="px-3 py-2.5 font-semibold">No</th>
              <th className="px-3 py-2.5 font-semibold">거래일</th>
              <th className="px-3 py-2.5 font-semibold">건명</th>
              <th className="px-3 py-2.5 font-semibold">등급</th>
              <th className="px-3 py-2.5 text-right font-semibold">수량</th>
              <th className="px-3 py-2.5 text-right font-semibold">매입 단가</th>
              <th className="px-3 py-2.5 text-right font-semibold">매입 총액</th>
            </tr>
          </thead>
          <tbody>
            {history.map((t, i) => (
              <tr
                key={t.date}
                className={cn("h-10 border-b border-line/70 last:border-0", t.condition === result.query.condition ? "bg-brand-soft/50 hover:bg-brand-soft" : "hover:bg-[#fffaf6]")}
              >
                <td className="px-3 text-mute">{i + 1}</td>
                <td className="px-3 text-mute">{t.date}</td>
                <td className="px-3 font-semibold">{t.title}</td>
                <td className="px-3">
                  <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-bold", GRADE_TONE[t.condition] ?? "bg-field text-sub")}>{conditionLabel(t.condition)}</span>
                </td>
                <td className="px-3 text-right">{t.quantity.toLocaleString()}대</td>
                <td className="px-3 text-right font-bold">{won(t.unit)}</td>
                <td className="px-3 text-right font-bold">{won(t.unit * t.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 bg-white shadow-[0_-1px_0_#ece6e1]">
            <tr>
              <td colSpan={4} className="px-3 py-3 font-bold">합계</td>
              <td className="px-3 py-3 text-right font-bold">{qty.toLocaleString()}대</td>
              <td className="px-3 py-3 text-right text-[15px] font-extrabold text-brand">
                <span className="mr-1 text-[11px] font-bold">평균</span>
                {won(avg)}
              </td>
              <td className="px-3 py-3 text-right font-bold">{won(amount)}</td>
            </tr>
          </tfoot>
        </table>
        </div>

        <p className="mt-4 shrink-0 rounded-xl bg-field px-4 py-2.5 text-xs text-mute">
          같은 모델 · 같은 사양 옵션의 최근 사내 매입 거래입니다. 회사 시세(시세표)는 이 거래들을 기준으로 정해요.
          <span className="ml-1.5 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand">같은 등급 강조</span>
        </p>
    </DetailModal>
  );
}

function DetailButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="bg-brand-gradient inline-flex items-center gap-0.5 rounded-lg px-2.5 py-1 text-xs font-bold text-white shadow-md shadow-brand/25 transition hover:brightness-110"
    >
      자세히 <ChevronRight className="h-3.5 w-3.5" />
    </button>
  );
}

/* ---------- 웹 시세 자세히: 검색 자료 표 (공식 출시가 → 다나와 신품가 → 중고 매물) ---------- */
type Site = "samsung" | "danawa" | "bunjang" | "joongna" | "daangn";

interface WebRow {
  site: Site;
  kind: "출시가 (참고)" | "신품 최저가" | "중고 매물";
  title: string;
  seller: string;
  price: number;
  href: string;
}

function SiteLogo({ site }: { site: Site }) {
  // 받은 로고 이미지가 있는 곳은 이미지, 없는 곳은 글자 로고
  if (site === "danawa") return <Image src="/brand/sites/danawa.jpg" alt="다나와" width={429} height={103} className="h-[15px] w-auto" />;
  if (site === "bunjang") return <Image src="/brand/sites/bunjang.png" alt="번개장터" width={736} height={278} className="h-[26px] w-auto" />;
  if (site === "daangn") return <Image src="/brand/sites/daangn.svg" alt="당근" width={850} height={238} className="h-[20px] w-auto" />;
  if (site === "joongna") return <span className="text-[13px] font-black tracking-tight text-[#0fbf5f]">중고나라</span>;
  return <span className="text-[12px] font-black tracking-[0.08em] text-[#1428a0]">SAMSUNG</span>;
}

function webRows(r: PriceResult): WebRow[] {
  const { model, option } = r;
  const code = `${model.modelCode}-${option.id.toUpperCase()}`;
  const q = encodeURIComponent(model.modelCode);
  const k = (v: number) => Math.round(v / 1000) * 1000;
  const launch = option.launchPrice ?? r.base * 2.4;
  const name = `${model.brand} ${model.name} ${code}`;
  const href: Record<Site, string> = {
    samsung: `https://www.samsung.com/sec/search/?keyword=${q}`,
    danawa: `https://search.danawa.com/dsearch.php?query=${encodeURIComponent(code)}`,
    bunjang: `https://m.bunjang.co.kr/search/products?q=${q}`,
    joongna: `https://web.joongna.com/search/${q}`,
    daangn: `https://www.daangn.com/kr/buy-sell/?search=${q}`,
  };

  // 1) 공식 출시가
  const rows: WebRow[] = [
    { site: "samsung", kind: "출시가 (참고)", title: `${name} (${optionSummary(option)})`, seller: "삼성닷컴 · 판매 종료", price: k(launch * 1.12) - 1000, href: href.samsung },
  ];

  // 2) 다나와 쇼핑몰별 신품가 (최저가 순)
  // 다나와 쇼핑몰별 최저가 상위 2곳 (2026.12.10 조회: 와이케이샵 1,303,000 · G마켓 1,326,770)
  const malls: [string, number][] = [["와이케이샵", 1], ["G마켓", 1.01824]];
  for (const [mall, f] of malls) rows.push({ site: "danawa", kind: "신품 최저가", title: `${name} 새상품`, seller: mall, price: Math.round((launch * f) / 10) * 10, href: href.danawa });

  // 3) 중고 매물: 사이트별로 묶어서 (번개장터 → 중고나라 → 당근)
  const bunjang = (option.webListings ?? []).map((l) => ({ ...l }));
  const daangnTitles = [`${model.name} 노트북 팝니다 (${model.modelCode})`, `삼성 노트북 ${model.modelCode} 충전기 포함`];
  const joongnaTitles = [`${model.name} ${model.modelCode} 풀박스 상태 좋아요`, `${model.brand} ${model.name} 15.6인치 ${option.cpu?.family ?? ""} 판매합니다`, `${model.modelCode} 사무용 노트북 직거래`];
  const med = r.sources.web?.median ?? r.base;
  // 중고나라 · 당근은 시연용 예시 매물: 번개장터와 비슷한 범위로
  const joongna = [0.965, 0.99, 1.01].map((f, i) => ({ site: "중고나라" as const, title: joongnaTitles[i], price: k(med * f) }));
  const daangn = [0.95, 0.98].map((f, i) => ({ site: "당근" as const, title: daangnTitles[i], price: k(med * f) }));
  // 같은 사이트끼리 모으고, 사이트 안에서는 가격 낮은 순
  // 상태는 같은 사이트 안에서 가격 순서와 맞게 (낮은 값 B급 → A급 → 높은 값 S급)
  const grade = (i: number, n: number) => (n <= 1 ? "A급" : i / (n - 1) < 0.34 ? "B급" : i / (n - 1) < 0.67 ? "A급" : "S급");
  const mixed = [bunjang, joongna, daangn].flatMap((g) => [...g].sort((a, b) => a.price - b.price).map((l, i, arr) => ({ ...l, grade: grade(i, arr.length) })));
  mixed.forEach((l) =>
    rows.push({
      site: l.site === "중고나라" ? "joongna" : l.site === "당근" ? "daangn" : "bunjang",
      kind: "중고 매물",
      title: l.title,
      seller: `개인 판매 · ${l.grade}`,
      price: l.price,
      href: l.site === "중고나라" ? href.joongna : l.site === "당근" ? href.daangn : href.bunjang,
    }),
  );
  return rows;
}

function WebDetail({ result, onClose }: { result: PriceResult; onClose: () => void }) {
  const { model, option } = result;
  const rows = webRows(result);
  const official = rows.find((x) => x.kind === "출시가 (참고)")!;
  const lowest = Math.min(...rows.filter((x) => x.kind === "신품 최저가").map((x) => x.price));
  const used = rows.filter((x) => x.kind === "중고 매물").map((x) => x.price).sort((a, b) => a - b);
  const usedMedian = used.length ? used[Math.floor(used.length / 2)] : 0;

  return (
    <DetailModal eyebrow="웹 시세 검색 자료" title="웹 시세 상세" subtitle={`${model.brand} ${model.name} ${model.modelCode} · ${optionSummary(option)}`} onClose={onClose}>
      <SummaryTiles
        items={[
          ["출시가 (참고)", won(official.price)],
          ["다나와 신품 최저가", won(lowest)],
          ["중고 매물 중앙값", won(usedMedian)],
          ["중고 매물", `${used.length}건 · ${won(used[0] ?? 0)} ~ ${won(used[used.length - 1] ?? 0)}`],
        ]}
      />

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto rounded-xl border border-line">
        <table className="w-full whitespace-nowrap text-[13px]">
          <thead>
            <tr className="sticky top-0 z-10 bg-[#faf7f5] text-left text-[11px] text-mute shadow-[0_1px_0_#ece6e1]">
              <th className="w-[120px] px-3 py-2.5 font-semibold">출처</th>
              <th className="px-3 py-2.5 font-semibold">구분</th>
              <th className="px-3 py-2.5 font-semibold">상품명</th>
              <th className="px-3 py-2.5 font-semibold">판매처 · 상태</th>
              <th className="px-3 py-2.5 text-right font-semibold">가격</th>
              <th className="px-3 py-2.5 text-right font-semibold">링크</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x, i) => (
              <tr key={i} className={cn("h-12 border-b border-line/70 last:border-0 hover:bg-[#fffaf6]", i > 0 && rows[i - 1].kind !== x.kind && "border-t-2 border-t-line")}>
                <td className="px-3">
                  <span className="flex h-7 items-center">
                    <SiteLogo site={x.site} />
                  </span>
                </td>
                <td className="px-3">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold",
                      x.kind === "출시가 (참고)" ? "bg-[#1428a0]/10 text-[#1428a0]" : x.kind === "신품 최저가" ? "bg-[#4db849]/12 text-[#2e8f2b]" : "bg-brand-soft text-brand",
                    )}
                  >
                    {x.kind}
                  </span>
                </td>
                <td className="max-w-[340px] truncate px-3 font-semibold" title={x.title}>
                  {x.title}
                </td>
                <td className="px-3 text-sub">{x.seller}</td>
                <td className="px-3 text-right font-bold">{won(x.price)}</td>
                <td className="px-3 text-right">
                  <a
                    href={x.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-brand/40 bg-brand-soft px-3 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
                  >
                    바로가기 <ExternalLink className="h-3 w-3" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 shrink-0 rounded-xl bg-field px-4 py-2.5 text-xs text-mute">
        웹 시세(중앙값)는 번개장터 중고 매물 판매가로 계산해요. 출시가는 공식 자료가 없어 참고값이고, 중고나라 · 당근 매물은 시연용 예시예요. 바로가기는 각 사이트 검색 결과로 연결돼요.
      </p>
    </DetailModal>
  );
}
