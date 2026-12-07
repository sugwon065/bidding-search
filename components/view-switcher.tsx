"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { BatteryFull, CheckCircle2, ImagePlus, Loader2, Monitor, ScanSearch, Signal, Smartphone, Wifi } from "lucide-react";
import { DEMO_MSG, type DemoPhotosMessage } from "@/components/photo-panel";
import { cn } from "@/lib/utils";

type ViewMode = "desktop" | "mobile";

const KEY = "ap_view";
const EVENT = "ap-view";
const PHONE = { w: 390, h: 844, bezel: 12 };

function subscribeView(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}
function subscribeResize(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}
const noop = () => () => {};

function setViewMode(mode: ViewMode) {
  localStorage.setItem(KEY, mode);
  window.dispatchEvent(new Event(EVENT));
}

/** 디자인 기준 캔버스: 어느 화면에서든 이 크기 그대로 비율만 맞춰 축소·확대합니다. */
export const STAGE = { w: 1400, h: 900, margin: 24 }; // 14:9

function useInFrame() {
  return useSyncExternalStore(noop, () => window.self !== window.top, () => false);
}
function useViewMode() {
  return useSyncExternalStore<ViewMode>(
    subscribeView,
    () => (localStorage.getItem(KEY) === "mobile" ? "mobile" : "desktop"),
    () => "desktop",
  );
}

/**
 * PC 화면: 1600×900 캔버스(그림판 구조)를 화면 가운데에 비율 고정으로 띄웁니다.
 * 모바일 미리보기: 휴대폰 프레임 안 iframe 으로 실제 휴대폰 폭 렌더링.
 */
export function ViewSwitcher({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const mode = useViewMode();
  const inFrame = useInFrame();
  const narrow = useSyncExternalStore(subscribeResize, () => window.innerWidth < 768, () => false);

  // 미리보기 안(iframe)·실제 휴대폰에서는 앱만 그대로 보여줍니다.
  if (inFrame || narrow) return <>{children}</>;
  if (mode === "desktop") return <Stage>{children}</Stage>;

  // 모바일 → PC: 미리보기에서 보던 화면 주소를 이어받습니다.
  const backToDesktop = () => {
    const loc = frameRef.current?.contentWindow?.location;
    setViewMode("desktop");
    if (loc) router.replace(loc.pathname + loc.search);
  };

  return (
    <>
      <PhonePreview frameRef={frameRef} />
      <div className="no-print fixed right-6 top-6 z-[60]">
        <ToggleButtons mode="mobile" onPick={(k) => k === "desktop" && backToDesktop()} />
      </div>
    </>
  );
}

function Stage({ children }: { children: React.ReactNode }) {
  const scale = useSyncExternalStore(
    subscribeResize,
    () => Math.min((window.innerWidth - STAGE.margin * 2) / STAGE.w, (window.innerHeight - STAGE.margin * 2) / STAGE.h),
    () => 1,
  );
  return (
    <div className="stage-outer fixed inset-0 grid place-items-center overflow-hidden bg-[#e8e3de]">
      <div className="stage-sizer" style={{ width: STAGE.w * scale, height: STAGE.h * scale }}>
        {/* transform 이 있는 캔버스는 안쪽 fixed 요소(서랍 등)의 기준이 됩니다 */}
        <div
          className="stage-canvas relative origin-top-left overflow-hidden rounded-[32px] border border-black/5 shadow-[0_24px_70px_rgba(90,50,20,.18)]"
          style={{ width: STAGE.w, height: STAGE.h, transform: `scale(${scale})`, background: "#f7f4f1" }}
        >
          <div className="stage-scroll h-full overflow-y-auto">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** PC 화면에서 헤더(프로필 옆)·로그인 화면에 놓는 전환 버튼 */
export function ViewToggle({ className }: { className?: string }) {
  const inFrame = useInFrame();
  if (inFrame) return null;
  return (
    <div className={cn("no-print hidden md:block", className)}>
      <ToggleButtons mode="desktop" onPick={(k) => k === "mobile" && setViewMode("mobile")} />
    </div>
  );
}

function ToggleButtons({ mode, onPick }: { mode: ViewMode; onPick: (k: ViewMode) => void }) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-line bg-white/90 p-1 shadow-sm backdrop-blur">
      {(
        [
          { key: "desktop", label: "PC", icon: Monitor },
          { key: "mobile", label: "모바일", icon: Smartphone },
        ] as const
      ).map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          onClick={() => onPick(key)}
          className={cn(
            "flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold transition",
            mode === key ? "bg-brand-gradient text-white shadow-lg shadow-brand/30" : "text-sub hover:text-brand",
          )}
        >
          <Icon className="h-4 w-4" />
          {label}
        </button>
      ))}
    </div>
  );
}

function PhonePreview({ frameRef }: { frameRef: React.RefObject<HTMLIFrameElement | null> }) {
  // 처음 열 때의 주소를 그대로 미리보기로 띄웁니다. 이후 이동은 iframe 안에서 일어납니다.
  const [src] = useState(() => window.location.pathname + window.location.search);
  // 휴대폰 안에서 넣은 사진을 바깥에 크게 보여줌
  const [demo, setDemo] = useState<DemoPhotosMessage | null>(null);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== DEMO_MSG.photos) return;
      const m = e.data as DemoPhotosMessage;
      // 넣을 사진을 고르는 동안만 보여주고, [사진 넣기] 뒤에는 휴대폰 화면만 남김
      setDemo(m.phase === "picking" && m.photos.length > 0 ? m : null);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);
  const insertPhotos = () => frameRef.current?.contentWindow?.postMessage({ type: DEMO_MSG.insert }, window.location.origin);
  const outerH = PHONE.h + PHONE.bezel * 2;
  const scale = useSyncExternalStore(
    subscribeResize,
    () => Math.min(1, (window.innerHeight - 64) / outerH),
    () => 1,
  );

  return (
    <div className="flex min-h-screen items-center justify-center gap-16 overflow-hidden px-8">
      <div className={cn("hidden max-w-xs", !demo && "xl:block")}>
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand">
          <Smartphone className="h-3.5 w-3.5" /> 모바일 미리보기
        </span>
        <h2 className="mt-5 text-3xl font-extrabold leading-snug tracking-tight">
          현장에서도
          <br />
          <span className="text-brand-gradient">사진 한 장으로 시세 확인</span>
        </h2>
        <p className="mt-4 text-sm leading-6 text-sub">
          휴대폰 화면 폭 {PHONE.w}px 기준입니다. 휴대폰에서는 사진으로 시세 찾기만 제공해요 (사진 → 조건 → 시세).
        </p>
      </div>

      <div style={{ width: (PHONE.w + PHONE.bezel * 2) * scale, height: outerH * scale }}>
        <div
          className="relative origin-top-left rounded-[56px] bg-[#05070d] shadow-[0_40px_80px_rgba(0,0,0,.55),inset_0_0_0_2px_#2a3140]"
          style={{ width: PHONE.w + PHONE.bezel * 2, height: outerH, padding: PHONE.bezel, transform: `scale(${scale})` }}
        >
          <div className="flex h-full flex-col overflow-hidden rounded-[44px] bg-canvas">
            {/* 상태 표시줄 + 다이내믹 아일랜드 */}
            <div className="relative flex h-[50px] shrink-0 items-center justify-between px-8 pt-1 text-[15px] font-semibold">
              <span>9:41</span>
              <span className="absolute left-1/2 top-[11px] h-[30px] w-[110px] -translate-x-1/2 rounded-full bg-[#05070d]" />
              <span className="flex items-center gap-1.5">
                <Signal className="h-4 w-4" />
                <Wifi className="h-4 w-4" />
                <BatteryFull className="h-5 w-5" />
              </span>
            </div>
            <iframe ref={frameRef} src={src} title="모바일 미리보기" className="w-full flex-1" />
          </div>
        </div>
      </div>

      {demo && <DemoPhotos demo={demo} onInsert={insertPhotos} />}
    </div>
  );
}

const DEMO_STATUS: Record<DemoPhotosMessage["phase"], string> = {
  idle: "",
  picking: "넣을 사진",
  uploading: "사진 올리는 중",
  ready: "스캔 대기",
  scanning: "사진에서 정보 읽는 중",
  done: "인식 완료",
};

/** 모바일 미리보기 옆: 지금 휴대폰에 넣은 사진을 크게 */
function DemoPhotos({ demo, onInsert }: { demo: DemoPhotosMessage; onInsert: () => void }) {
  const { phase, photos } = demo;
  return (
    <div className="w-[min(460px,34vw)] shrink-0">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand">
          <Smartphone className="h-3.5 w-3.5" /> {phase === "picking" ? "휴대폰에 넣을" : "휴대폰에 넣은"} 사진 {photos.length}장
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold",
            phase === "done" ? "bg-[#e8f8f0] text-[#18a869]" : "bg-white text-sub shadow-sm",
          )}
        >
          {phase === "done" ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : phase === "ready" ? (
            <ScanSearch className="h-3.5 w-3.5" />
          ) : phase === "picking" ? (
            <ImagePlus className="h-3.5 w-3.5" />
          ) : (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          )}
          {DEMO_STATUS[phase]}
        </span>
      </div>

      <div className="mt-4 space-y-4">
        {photos.map((p, i) => (
          <figure key={p.url} className="overflow-hidden rounded-3xl bg-white p-3 shadow-float">
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-field">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.title} className={cn("h-full w-full object-contain transition", phase === "uploading" && "opacity-60")} />
              {phase === "scanning" && (
                <div className="absolute inset-0 bg-brand/10">
                  <div className="animate-scan absolute inset-x-0 h-[3px] bg-brand shadow-[0_0_14px_3px_rgba(242,111,48,.7)]" style={{ animationDelay: `${i * 0.4}s` }} />
                </div>
              )}
            </div>
            <figcaption className="mt-2.5 flex items-center justify-between px-1 text-sm">
              <b>
                {i + 1}. {p.title}
              </b>
              <span className="truncate pl-3 text-xs text-mute">{p.name}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      {phase === "picking" && (
        <button
          onClick={onInsert}
          className="bg-brand-gradient mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-extrabold text-white shadow-lg shadow-brand/30 transition hover:brightness-110"
        >
          <ImagePlus className="h-5 w-5" /> 사진 넣기
        </button>
      )}
    </div>
  );
}
