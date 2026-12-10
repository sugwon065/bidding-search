"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

/**
 * 자세히 보기 팝업 틀: 화면(대시보드 캔버스)과 같은 비율로 가로·세로 80%.
 * 내용은 children 으로 받고, 스크롤 영역은 children 쪽에서 flex-1 로 채웁니다.
 */
export function DetailModal({
  eyebrow,
  title,
  subtitle,
  onClose,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2a2827]/40 backdrop-blur-sm" onClick={onClose}>
      <div className="flex h-[80%] w-[80%] flex-col rounded-3xl bg-white p-7 text-ink shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex shrink-0 items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-brand">{eyebrow}</p>
            <h2 className="mt-1 text-xl font-extrabold">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-mute">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="닫기" className="grid h-9 w-9 place-items-center rounded-xl text-mute transition hover:bg-field hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** 팝업 위쪽 요약 칸 (4칸) */
export function SummaryTiles({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <div className="mt-5 grid shrink-0 grid-cols-4 gap-3">
      {items.map(([label, v]) => (
        <div key={label} className="rounded-2xl bg-field px-4 py-3">
          <p className="text-[11px] font-semibold text-mute">{label}</p>
          <p className="mt-1 whitespace-nowrap text-[15px] font-extrabold tracking-tight">{v}</p>
        </div>
      ))}
    </div>
  );
}
