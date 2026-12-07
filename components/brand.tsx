import Image from "next/image";
import { cn } from "@/lib/utils";

/** 이트너스 CI 원본 비율 (1130 × 210) */
const CI_RATIO = 1130 / 210;

/**
 * 이트너스 로고 + 서비스 이름.
 * size 는 전체 높이 기준(기존 아이콘 크기와 같은 값)이며, 로고 글자 높이는 그 절반 정도입니다.
 * tone="white" 는 주황 배경 위에 놓을 때 씁니다.
 */
export function Logo({ size = 40, className, tone = "color" }: { size?: number; className?: string; tone?: "color" | "white" }) {
  const h = Math.round(size * 0.55);
  return (
    <div className={cn("flex items-center gap-3", className)} style={{ height: size }}>
      <Image
        src={tone === "white" ? "/brand/etners-logo-white.png" : "/brand/etners-logo.png"}
        alt="etners"
        width={Math.round(h * CI_RATIO)}
        height={h}
        priority
      />
      <span className={cn("h-[55%] w-px", tone === "white" ? "bg-white/50" : "bg-line")} />
      <span className={cn("font-bold tracking-tight whitespace-nowrap", tone === "white" ? "text-white" : "text-ink")} style={{ fontSize: Math.max(13, Math.round(size * 0.4)) }}>
        자산 시세
      </span>
    </div>
  );
}

/** 회사소개서처럼 하얀 바탕 위 주황 동심원 장식 */
export function Backdrop() {
  return (
    <div aria-hidden className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -right-[220px] -top-[300px] h-[760px] w-[760px] rounded-full border border-brand/20" />
      <div className="absolute -right-[120px] -top-[200px] h-[560px] w-[560px] rounded-full border border-dashed border-brand/25" />
      <div className="absolute -right-[20px] -top-[100px] h-[360px] w-[360px] rounded-full border border-brand/15" />
      <div className="absolute -right-24 -top-40 h-[520px] w-[520px] rounded-full bg-brand/8 blur-3xl" />
      <div className="absolute -bottom-56 -left-40 h-[560px] w-[560px] rounded-full border border-brand/12" />
      <div className="absolute -bottom-48 -left-32 h-[460px] w-[460px] rounded-full bg-brand-2/10 blur-3xl" />
    </div>
  );
}
