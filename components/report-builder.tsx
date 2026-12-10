"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, FileText, Loader2 } from "lucide-react";
import { saveJob, toast, useStoredUser, type JobItem } from "@/lib/client-store";
import { cn } from "@/lib/utils";

/* ---------- 보고서 만들기 (시연용: 진행 과정만 보여주고 저장된 보고서로 이동) ---------- */
const BUILD_STEPS = ["시세 데이터 정리", "출처별 시세 비교", "6개월 추이 · 거래 이력 반영", "보고서 문서 작성"];
const BUILD_MS = 3600;

export function ReportBuilder({ item, title, to, dashboard }: { item: JobItem; title: string; to: string; dashboard?: string }) {
  const router = useRouter();
  const user = useStoredUser();
  const [progress, setProgress] = useState(0);
  // 화면이 다시 그려져도 처음 받은 내용으로 한 번만 진행
  const [job] = useState(() => ({ item, title, dashboard }));

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      const p = Math.min(100, ((Date.now() - start) / BUILD_MS) * 100);
      setProgress(p);
      if (p >= 100) {
        clearInterval(timer);
        // 이전 작업에도 남기고, 화면은 미리 만들어 둔 PDF 보고서로 이동 (시연용)
        saveJob({ title: job.title, memo: "", author: user?.name ?? "demo", items: [job.item], total: job.item.total, dashboard: job.dashboard });
        toast("보고서를 만들었습니다");
        router.push(to);
      }
    }, 60);
    return () => clearInterval(timer);
  }, [job, user?.name, router, to]);

  const stepIdx = Math.min(BUILD_STEPS.length - 1, Math.floor((progress / 100) * BUILD_STEPS.length));

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-[#2a2827]/40 backdrop-blur-sm">
      <div className="w-[min(440px,calc(100vw-32px))] rounded-3xl bg-white p-6 text-ink shadow-2xl md:p-8">
        <div className="flex items-center gap-3">
          <span className="bg-brand-gradient grid h-11 w-11 place-items-center rounded-2xl text-white">
            <FileText className="h-5 w-5" />
          </span>
          <div>
            <p className="text-lg font-extrabold">보고서를 만드는 중입니다</p>
            <p className="text-xs text-mute">{title}</p>
          </div>
        </div>

        <div className="mt-6 h-2 overflow-hidden rounded-full bg-field">
          <div className="bg-brand-gradient h-full rounded-full transition-[width] duration-75" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-right text-xs font-bold text-brand">{Math.floor(progress)}%</p>

        <ul className="mt-3 space-y-2.5">
          {BUILD_STEPS.map((label, i) => {
            const done = progress >= 100 || i < stepIdx;
            const active = !done && i === stepIdx;
            return (
              <li key={label} className={cn("flex items-center gap-2.5 text-sm", done ? "text-ink" : active ? "font-bold text-ink" : "text-mute")}>
                <span
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-full",
                    done ? "bg-brand text-white" : active ? "bg-brand-soft text-brand" : "bg-field text-mute",
                  )}
                >
                  {done ? <Check className="h-3 w-3" strokeWidth={3} /> : active ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                </span>
                {label}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
