"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Calculator, Check, Database, Globe, Loader2, Search, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- 시세 조회 진행 화면 (시연용: 실제 조회는 바로 끝나지만 단계별로 보여줌) ---------- */
/** 단계별 시간 (ms): DB 조회 · 웹 검색 · AI 분석 · 산출 */
const STEP_MS = [4000, 4000, 2000, 2000];
/** 모바일: 총 2초 (단계마다 0.5초) */
const STEP_MS_MOBILE = [500, 500, 500, 500];
const total = (steps: number[]) => steps.reduce((a, b) => a + b, 0);
export const LOOKUP_MS = total(STEP_MS);

const STEPS = [
  { icon: Database, label: "사내 거래 DB 조회", detail: "최근 6개월 매각·매입 이력 확인" },
  { icon: Globe, label: "웹 시세 검색", detail: "번개장터 · 중고나라 매물 수집" },
  { icon: Sparkles, label: "AI 시세 분석", detail: "사양 · 상태 보정, 이상 매물 제외" },
  { icon: Calculator, label: "예상 매입가 산출", detail: "출처별 시세 비교 · 단가 계산" },
];

/** 조회 응답과 최소 대기 시간을 함께 기다립니다. */
export function withLookupDelay<T>(p: Promise<T>, mobile = false): Promise<T> {
  const ms = total(mobile ? STEP_MS_MOBILE : STEP_MS);
  return Promise.all([p, new Promise((r) => setTimeout(r, ms))]).then(([v]) => v);
}

/** 0 → 100 진행률 (시간 기준) */
function useProgress(steps: number[] = STEP_MS) {
  const all = total(steps);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      const p = Math.min(100, ((Date.now() - start) / all) * 100);
      setProgress(p);
      if (p >= 100) clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
  }, [all]);
  // 지난 시간으로 지금 단계와 단계 안 진행(0~1)을 구함
  const elapsed = (progress / 100) * all;
  let stepIdx = 0;
  let start = 0;
  while (stepIdx < steps.length - 1 && elapsed >= start + steps[stepIdx]) start += steps[stepIdx++];
  const local = Math.min(1, (elapsed - start) / steps[stepIdx]);
  return { progress, stepIdx, local };
}

export function LookupProgress({ overlay, title }: { overlay?: boolean; title?: string }) {
  if (overlay) return <CompactProgress title={title} />;
  return <StageProgress title={title} />;
}

/* ================================================================
 * PC: 대시보드와 같은 크기의 진행 화면
 *  ┌ 단계 목록 (지금 단계 강조) ┬──── 단계별 연출 ─────────────┐
 * ================================================================ */
function StageProgress({ title }: { title?: string }) {
  const { progress, stepIdx, local } = useProgress();

  return (
    <div className="flex h-full flex-col">
      <div className="grid min-h-0 flex-1 grid-cols-[360px_minmax(0,1fr)] gap-5 rounded-3xl bg-white p-6 text-ink shadow-float">
        {/* 왼쪽: 진행률 + 단계 */}
        <div className="flex min-h-0 flex-col">
          <div className="flex items-center gap-3">
            <span className="bg-brand-gradient grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white shadow-lg shadow-brand/30">
              <Loader2 className="h-6 w-6 animate-spin" />
            </span>
            <div className="min-w-0">
              <p className="text-xl font-extrabold">시세를 조회하는 중입니다</p>
              {title && <p className="truncate text-sm text-mute">{title}</p>}
            </div>
          </div>

          <div className="mt-6 flex items-end justify-between">
            <p className="text-[52px] font-black leading-none tracking-tight text-brand tabular-nums">
              {Math.floor(progress)}
              <span className="text-2xl">%</span>
            </p>
            <p className="pb-1 text-xs font-semibold text-mute">
              {stepIdx + 1} / {STEPS.length} 단계
            </p>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-field">
            <div className="bg-brand-gradient h-full rounded-full transition-[width] duration-75" style={{ width: `${progress}%` }} />
          </div>

          <ul className="mt-6 flex min-h-0 flex-1 flex-col justify-between gap-2">
            {STEPS.map(({ icon: Icon, label, detail }, i) => {
              const done = progress >= 100 || i < stepIdx;
              const active = !done && i === stepIdx;
              return (
                <li
                  key={label}
                  className={cn(
                    "flex flex-1 items-center gap-3.5 rounded-2xl border-2 px-4 transition-all duration-300",
                    active && "bg-brand-gradient scale-[1.03] border-transparent text-white shadow-xl shadow-brand/30",
                    done && "border-brand/25 bg-brand-soft/60",
                    !active && !done && "border-line text-mute",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
                      active ? "animate-glow bg-white text-brand" : done ? "bg-brand text-white" : "bg-field text-mute",
                    )}
                  >
                    {done ? <Check className="h-5 w-5" strokeWidth={3} /> : <Icon className={cn("h-5 w-5", active && "animate-pulse")} />}
                  </span>
                  <div className="min-w-0">
                    <p className={cn("text-[15px] font-extrabold", done && "text-ink")}>
                      {i + 1}. {label}
                    </p>
                    <p className={cn("truncate text-xs", active ? "text-white/85" : "text-mute")}>{done ? "완료" : detail}</p>
                  </div>
                  {active && <span className="ml-auto shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold">진행 중</span>}
                </li>
              );
            })}
          </ul>
        </div>

        {/* 오른쪽: 단계별 연출 (단계가 바뀌면 다시 등장) */}
        <div className="relative min-h-0 overflow-hidden rounded-3xl bg-[#faf6f3]">
          <div key={stepIdx} className="animate-pop absolute inset-0 flex flex-col items-center justify-center p-8">
            {stepIdx === 0 && <DbScene t={local} />}
            {stepIdx === 1 && <WebScene t={local} />}
            {stepIdx === 2 && <AiScene t={local} />}
            {stepIdx === 3 && <CalcScene t={local} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function SceneTitle({ children, sub }: { children: React.ReactNode; sub: string }) {
  return (
    <div className="text-center">
      <p className="text-2xl font-black tracking-tight">{children}</p>
      <p className="mt-1 text-sm text-mute">{sub}</p>
    </div>
  );
}

/* 1. 사내 거래 DB: 엑셀 아이콘 + 거래 행이 하나씩 쌓임 */
const DB_ROWS = [
  ["2026.12.05", "A대학교 불용품 매각", "3등급", "442,000원"],
  ["2026.11.24", "A대학교 불용품 매각", "1등급", "488,000원"],
  ["2026.11.21", "A대학교 불용품 매각", "1등급", "478,000원"],
  ["2026.11.17", "E금융 IT자산 처분", "3등급", "445,000원"],
  ["2026.11.13", "A대학교 불용품 매각", "2등급", "488,000원"],
  ["2026.11.12", "D병원 불용 물품", "1등급", "504,000원"],
];

function DbScene({ t }: { t: number }) {
  const shown = Math.max(1, Math.ceil(t * DB_ROWS.length));
  const count = Math.round(t * 20);
  return (
    <div className="flex w-full max-w-[620px] flex-col items-center gap-6">
      <div className="relative">
        <span className="absolute inset-0 animate-ping rounded-3xl bg-[#1f9d57]/25" />
        <div className="relative grid h-24 w-24 place-items-center rounded-3xl bg-white shadow-xl">
          <Image src="/brand/sites/excel.jpg" alt="엑셀" width={500} height={500} className="h-16 w-16 animate-bounce" />
        </div>
      </div>
      <SceneTitle sub="시세표 · 사내 거래 DB에서 같은 사양 거래를 찾고 있어요">
        사내 거래 <span className="text-[#1f9d57] tabular-nums">{count}</span>건 조회
      </SceneTitle>
      <div className="relative w-full overflow-hidden rounded-2xl border border-line bg-white text-[13px]">
        <span className="animate-sweep pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-transparent via-[#1f9d57]/12 to-transparent" />
        {DB_ROWS.slice(0, shown).map((r) => (
          <div key={r[0]} className="animate-pop grid grid-cols-[100px_1fr_60px_90px] items-center gap-3 border-b border-line/70 px-4 py-2 last:border-0">
            <span className="text-mute">{r[0]}</span>
            <span className="truncate font-semibold">{r[1]}</span>
            <span>{r[2]}</span>
            <span className="text-right font-bold">{r[3]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 2. 웹 검색: 사이트 로고가 돌면서 차례로 검색 전환 */
type Site = { key: string; name: string; logo?: { src: string; w: number; h: number; className: string } };
const SITES: Site[] = [
  { key: "bunjang", name: "번개장터", logo: { src: "/brand/sites/bunjang.png", w: 735, h: 272, className: "h-8 w-auto" } },
  { key: "joongna", name: "중고나라" },
  { key: "danawa", name: "다나와", logo: { src: "/brand/sites/danawa.jpg", w: 429, h: 103, className: "h-5 w-auto" } },
  { key: "naver", name: "네이버 쇼핑", logo: { src: "/brand/sites/naver.webp", w: 1280, h: 246, className: "h-5 w-auto" } },
  { key: "daangn", name: "당근", logo: { src: "/brand/sites/daangn.svg", w: 850, h: 238, className: "h-6 w-auto" } },
];
const FOUND = [
  { site: "번개장터", price: "489,000원" },
  { site: "중고나라", price: "505,000원" },
  { site: "번개장터", price: "523,200원" },
  { site: "다나와", price: "1,303,000원" },
  { site: "번개장터", price: "534,100원" },
  { site: "당근", price: "513,000원" },
];

function SiteChip({ site, active }: { site: Site; active: boolean }) {
  return (
    <div
      className={cn(
        "grid h-14 w-[120px] place-items-center rounded-2xl bg-white shadow-lg transition-all duration-200",
        active ? "scale-125 ring-[3px] ring-brand" : "opacity-80",
      )}
    >
      {site.logo ? (
        <Image src={site.logo.src} alt={site.name} width={site.logo.w} height={site.logo.h} className={site.logo.className} />
      ) : (
        <span className="text-[15px] font-black tracking-tight text-[#0fbf5f]">{site.name}</span>
      )}
    </div>
  );
}

function WebScene({ t }: { t: number }) {
  const cur = Math.min(SITES.length - 1, Math.floor(t * SITES.length));
  const found = Math.ceil(t * FOUND.length);
  const R = 150;
  return (
    <div className="grid w-full max-w-[760px] grid-cols-[minmax(0,1fr)_220px] items-center gap-6">
      <div className="relative mx-auto grid h-[380px] w-[380px] place-items-center">
        {/* 궤도 */}
        <span className="absolute h-[300px] w-[300px] rounded-full border-2 border-dashed border-brand/25" />
        <div className="animate-orbit absolute h-[300px] w-[300px]">
          {SITES.map((s, i) => {
            const a = (360 / SITES.length) * i;
            return (
              <div key={s.key} className="absolute left-1/2 top-1/2" style={{ transform: `translate(-50%, -50%) rotate(${a}deg) translate(${R}px) rotate(${-a}deg)` }}>
                <div className="animate-orbit-rev">
                  <SiteChip site={s} active={i === cur} />
                </div>
              </div>
            );
          })}
        </div>
        {/* 가운데: 검색 중인 사이트 */}
        <div className="relative z-10 grid h-32 w-32 place-items-center rounded-full bg-brand-gradient text-white shadow-2xl shadow-brand/40">
          <span className="absolute inset-0 animate-ping rounded-full bg-brand/30" />
          <div className="relative text-center">
            <Search className="mx-auto h-7 w-7" />
            <p key={cur} className="animate-pop mt-1 text-[13px] font-extrabold">{SITES[cur].name}</p>
            <p className="text-[10px] text-white/80">검색 중</p>
          </div>
        </div>
      </div>

      {/* 오른쪽: 수집된 매물 */}
      <div>
        <p className="text-lg font-black">
          매물 <span className="text-brand tabular-nums">{Math.round(t * 13)}</span>건 수집
        </p>
        <p className="mb-3 text-xs text-mute">사이트를 바꿔 가며 검색하고 있어요</p>
        <div className="space-y-2">
          {FOUND.slice(0, found).map((f, i) => (
            <div key={i} className="animate-pop flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[13px] shadow-sm">
              <span className="font-semibold text-sub">{f.site}</span>
              <span className="font-extrabold">{f.price}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* 3. AI 분석: 가격 점들 → 이상 매물 제외 → 보정 */
const DOTS = [
  { v: 0.08, out: true },
  { v: 0.32 },
  { v: 0.4 },
  { v: 0.46 },
  { v: 0.5 },
  { v: 0.55 },
  { v: 0.6 },
  { v: 0.95, out: true },
];

function AiScene({ t }: { t: number }) {
  const phase = t < 0.4 ? 0 : t < 0.75 ? 1 : 2; // 수집 → 이상 매물 제외 → 보정
  const labels = ["매물 가격 분포 확인", "이상 매물 2건 제외", "사양 · 상태 보정 완료"];
  return (
    <div className="flex w-full max-w-[640px] flex-col items-center gap-8">
      <div className="relative grid h-24 w-24 place-items-center rounded-3xl bg-gradient-to-br from-[#7b5cff] to-[#f26f30] text-white shadow-xl">
        <Sparkles className="h-11 w-11 animate-spin [animation-duration:3s]" />
      </div>
      <SceneTitle sub="AI가 매물 가격을 정리하고 있어요">
        <span key={phase} className="animate-pop inline-block">
          {labels[phase]}
        </span>
      </SceneTitle>

      <div className="w-full rounded-2xl bg-white p-6 shadow-sm">
        <div className="relative h-16">
          <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-field" />
          {/* 적정 구간 */}
          <div
            className="absolute top-1/2 h-4 -translate-y-1/2 rounded-full bg-brand/25 transition-all duration-500"
            style={{ left: phase === 2 ? "38%" : "28%", width: phase === 2 ? "18%" : "38%" }}
          />
          {DOTS.map((d, i) => (
            <span
              key={i}
              className={cn(
                "absolute top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-white shadow transition-all duration-300",
                d.out && phase >= 1 ? "scale-75 bg-[#ef5b7a] opacity-60" : "bg-brand",
              )}
              style={{ left: `${d.v * 100}%` }}
            >
              {d.out && phase >= 1 && <X className="h-3 w-3 text-white" strokeWidth={4} />}
            </span>
          ))}
        </div>
        <div className="mt-3 flex justify-between text-[11px] font-semibold text-mute">
          <span>낮은 가격</span>
          <span>높은 가격</span>
        </div>
      </div>
    </div>
  );
}

/* 4. 예상 매입가 산출: 계산식이 하나씩 붙고 숫자가 굴러감 */
const FORMULA = ["기준가", "× 상태 등급", "× 구성품", "× OS 라이선스", "× 수량"];

function CalcScene({ t }: { t: number }) {
  const shown = Math.max(1, Math.ceil(t * FORMULA.length));
  // 숫자가 굴러가는 효과 (진행에 따라 바뀜)
  const roll = Math.floor(t * 400);
  const digits = String(300 + ((roll * 7) % 600)).padStart(3, "0");
  return (
    <div className="flex w-full max-w-[680px] flex-col items-center gap-8">
      <div className="grid h-24 w-24 place-items-center rounded-3xl bg-ink text-white shadow-xl">
        <Calculator className="h-11 w-11 animate-pulse" />
      </div>
      <SceneTitle sub="출처별 시세를 비교해 단가를 계산하고 있어요">예상 매입가 산출</SceneTitle>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {FORMULA.slice(0, shown).map((f) => (
          <span key={f} className="animate-pop rounded-xl bg-white px-4 py-2.5 text-[15px] font-extrabold shadow-sm">
            {f}
          </span>
        ))}
      </div>
      <p className="rounded-2xl bg-brand-gradient px-8 py-4 text-[44px] font-black leading-none tracking-tight text-white shadow-xl shadow-brand/30 tabular-nums">
        {digits},000<span className="text-2xl">원</span>
      </p>
    </div>
  );
}

/* ================================================================
 * 모바일: 휴대폰 화면 위에 덮는 작은 카드
 * ================================================================ */
function CompactProgress({ title }: { title?: string }) {
  const { progress, stepIdx } = useProgress(STEP_MS_MOBILE);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-[#2a2827]/40 backdrop-blur-sm">
      <div className="w-[min(440px,calc(100vw-32px))] rounded-3xl bg-white p-6 text-left text-ink shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="bg-brand-gradient grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white">
            <Loader2 className="h-5 w-5 animate-spin" />
          </span>
          <div className="min-w-0">
            <p className="text-lg font-extrabold">시세를 조회하는 중입니다</p>
            {title && <p className="truncate text-xs text-mute">{title}</p>}
          </div>
        </div>

        <div className="mt-6 h-2 overflow-hidden rounded-full bg-field">
          <div className="bg-brand-gradient h-full rounded-full transition-[width] duration-75" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-right text-xs font-bold text-brand">{Math.floor(progress)}%</p>

        <ul className="mt-3 space-y-3">
          {STEPS.map(({ icon: Icon, label, detail }, i) => {
            const done = progress >= 100 || i < stepIdx;
            const active = !done && i === stepIdx;
            return (
              <li key={label} className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-xl",
                    done ? "bg-brand text-white" : active ? "bg-brand-soft text-brand" : "bg-field text-mute",
                  )}
                >
                  {done ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icon className={cn("h-4 w-4", active && "animate-pulse")} />}
                </span>
                <div className="min-w-0">
                  <p className={cn("text-sm", done ? "text-ink" : active ? "font-bold text-ink" : "text-mute")}>
                    {i + 1}. {label}
                    {active && <span className="ml-1.5 text-xs font-semibold text-brand">진행 중…</span>}
                  </p>
                  <p className="truncate text-xs text-mute">{detail}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
