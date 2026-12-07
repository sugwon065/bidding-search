"use client";

import { useEffect, useState } from "react";
import { Check, Database, Globe, Loader2, Sparkles, Calculator } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- 시세 조회 진행 화면 (시연용: 실제 조회는 바로 끝나지만 단계별로 보여줌) ---------- */
export const LOOKUP_MS = 2700;

const STEPS = [
  { icon: Database, label: "사내 거래 DB 조회", detail: "최근 6개월 매각·매입 이력 확인" },
  { icon: Globe, label: "웹 시세 검색", detail: "번개장터 · 중고나라 매물 수집" },
  { icon: Sparkles, label: "AI 시세 분석", detail: "사양 · 상태 보정, 이상 매물 제외" },
  { icon: Calculator, label: "예상 매입가 산출", detail: "출처별 시세 비교 · 단가 계산" },
];

/** 조회 응답과 최소 대기 시간을 함께 기다립니다. */
export function withLookupDelay<T>(p: Promise<T>): Promise<T> {
  return Promise.all([p, new Promise((r) => setTimeout(r, LOOKUP_MS))]).then(([v]) => v);
}

export function LookupProgress({ overlay, title }: { overlay?: boolean; title?: string }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      const p = Math.min(100, ((Date.now() - start) / LOOKUP_MS) * 100);
      setProgress(p);
      if (p >= 100) clearInterval(timer);
    }, 60);
    return () => clearInterval(timer);
  }, []);

  const stepIdx = Math.min(STEPS.length - 1, Math.floor((progress / 100) * STEPS.length));

  const card = (
    <div className="w-[min(440px,calc(100vw-32px))] rounded-3xl bg-white p-6 text-left text-ink shadow-2xl md:p-8">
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
  );

  if (!overlay) return <div className="mt-16 grid place-items-center">{card}</div>;
  return <div className="fixed inset-0 z-[70] grid place-items-center bg-[#2a2827]/40 backdrop-blur-sm">{card}</div>;
}
