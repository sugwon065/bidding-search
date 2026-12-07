"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, CloudUpload, FileImage, ImagePlus, MonitorCog, RotateCcw, ScanLine, ScanSearch, Sparkles, Tag } from "lucide-react";
import type { OcrResult, PhotoKind } from "@/lib/ocr";
import { cn } from "@/lib/utils";

const SLOTS: { kind: PhotoKind; title: string; hint: string; icon: typeof Tag }[] = [
  { kind: "label", title: "제품 라벨", hint: "바닥면 모델코드 스티커", icon: Tag },
  { kind: "sysinfo", title: "시스템 정보", hint: "설정 › 시스템 › 정보 캡처", icon: MonitorCog },
];

const SOURCE_STYLE: Record<PhotoKind, string> = {
  label: "bg-[#fff1e8] text-brand",
  sysinfo: "bg-[#e8f8f0] text-[#18a869]",
};

/** [샘플로 시연]에 쓰는 사진 */
const SAMPLE_FILES = [
  { name: "NT750XFT_바닥라벨.jpg", size: 418302, url: "/samples/nt750xft-label.svg" },
  { name: "시스템정보_캡처.png", size: 231775, url: "/samples/nt750xft-sysinfo.svg" },
];

interface UploadFile {
  name: string;
  size: number;
  url: string;
  progress: number;
}

/**
 * picking = (모바일 미리보기) 샘플을 골랐고, 바깥 화면의 [사진 넣기]를 기다리는 중
 * ready = 업로드 끝, 스캔 시작 버튼을 기다리는 중
 */
type Phase = "idle" | "picking" | "uploading" | "ready" | "scanning" | "done";

/** 모바일 미리보기(iframe) 바깥 화면에 지금 넣은 사진·진행 상태를 알립니다. */
export const DEMO_MSG = { photos: "ap-demo-photos", insert: "ap-demo-insert" } as const;
export interface DemoPhotosMessage {
  type: typeof DEMO_MSG.photos;
  phase: Phase;
  photos: { url: string; name: string; title: string }[];
}
function notifyOutside(phase: Phase, files: { url: string; name: string }[]) {
  if (typeof window === "undefined" || window.self === window.top) return;
  const msg: DemoPhotosMessage = {
    type: DEMO_MSG.photos,
    phase,
    // blob: 주소를 바깥(같은 출처)에서도 열 수 있게 절대 주소로
    photos: files.map((f, i) => ({ url: new URL(f.url, window.location.href).href, name: f.name, title: SLOTS[i]?.title ?? "" })),
  };
  window.parent.postMessage(msg, window.location.origin);
}

const sizeText = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)}MB` : `${Math.round(b / 1024)}KB`);

/**
 * 사진 업로드 → 정보 판독 → DB 매칭 → 자동 채우기.
 * MVP: 업로드는 실제 파일을 고르되, 판독 결과는 시연용 값을 씁니다.
 */
/** touch: 휴대폰 화면용 안내 문구 */
export function PhotoPanel({ onRecognized, touch }: { onRecognized: (result: OcrResult) => void; touch?: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [result, setResult] = useState<OcrResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = phase === "uploading" || phase === "scanning";

  const begin = (picked: Omit<UploadFile, "progress">[]) => {
    if (busy || picked.length === 0) return;
    const list = picked.slice(0, 2).map((f) => ({ ...f, progress: 0 }));
    setFiles(list);
    setResult(null);
    setPhase("uploading");
    notifyOutside("uploading", list);

    // 업로드 진행률 연출 (파일마다 속도 다르게)
    const speeds = list.map((f, i) => Math.max(4, Math.round(9 - f.size / 120000)) + i);
    let current = list;
    const timer = setInterval(() => {
      current = current.map((f, i) => ({ ...f, progress: Math.min(100, f.progress + speeds[i] + Math.random() * 4) }));
      setFiles(current);
      if (current.every((f) => f.progress >= 100)) {
        clearInterval(timer);
        const done = current;
        // 바로 스캔하지 않고 [스캔 시작]을 기다림
        setTimeout(() => {
          setPhase("ready");
          notifyOutside("ready", done);
        }, 250);
      }
    }, 90);
  };

  const scan = async (uploaded: UploadFile[]) => {
    setPhase("scanning");
    notifyOutside("scanning", uploaded);
    const res = await fetch("/api/ocr", { method: "POST" });
    const data = (await res.json()) as OcrResult;
    // 화면에는 사용자가 올린 사진을 그대로 보여줌
    const withImages: OcrResult = { ...data, photos: data.photos.map((p, i) => (uploaded[i] ? { ...p, image: uploaded[i].url } : p)) };
    setResult(withImages);
    setPhase("done");
    notifyOutside("done", uploaded);
    onRecognized(withImages);
  };

  // 샘플로 시연: 모바일 미리보기 안이면 바깥 화면에 사진을 먼저 보여주고 [사진 넣기]를 기다림
  const pickSample = () => {
    if (window.self === window.top) return begin(SAMPLE_FILES);
    setFiles([]);
    setResult(null);
    setPhase("picking");
    notifyOutside("picking", SAMPLE_FILES);
  };

  // 바깥 화면의 [사진 넣기] 버튼 → 휴대폰에 사진이 들어옴
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== DEMO_MSG.insert) return;
      if (phase === "picking") begin(SAMPLE_FILES);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  });

  const fromFileList = (list: FileList | null) => {
    if (!list) return;
    begin(Array.from(list).filter((f) => f.type.startsWith("image/")).map((f) => ({ name: f.name, size: f.size, url: URL.createObjectURL(f) })));
  };

  const reset = () => {
    setPhase("idle");
    setFiles([]);
    setResult(null);
    notifyOutside("idle", []);
  };

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => { fromFileList(e.target.files); e.target.value = ""; }} />

      {phase === "picking" ? (
        /* ---------- 바깥 화면에서 사진 넣기 대기 ---------- */
        <div className="rounded-2xl border-2 border-dashed border-brand/50 bg-brand-soft p-5 text-center">
          <span className="mx-auto grid h-12 w-12 animate-pulse place-items-center rounded-2xl bg-white text-brand shadow-sm">
            <ImagePlus className="h-6 w-6" />
          </span>
          <p className="mt-3 font-bold">사진 2장을 고르는 중</p>
          <p className="mt-1 text-xs text-sub">옆 화면에서 [사진 넣기]를 누르면 여기로 들어와요</p>
        </div>
      ) : phase === "idle" ? (
        /* ---------- 업로드 영역 ---------- */
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); fromFileList(e.dataTransfer.files); }}
          className={cn(
            "cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition",
            dragging ? "border-brand bg-[#fff1e8]" : "border-line bg-field hover:border-brand/60",
          )}
        >
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-brand shadow-sm">
            <CloudUpload className="h-6 w-6" />
          </span>
          <p className="mt-3 font-bold">{touch ? "눌러서 사진을 찍거나 앨범에서 고르세요" : "사진을 끌어다 놓거나 클릭해서 올리세요"}</p>
          <p className="mt-1 text-xs text-mute">최대 2장 · JPG, PNG, WEBP</p>
          <div className="mt-4 grid grid-cols-2 gap-2 text-left">
            {SLOTS.map(({ kind, title, hint, icon: Icon }, i) => (
              <div key={kind} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5">
                <Icon className="h-4 w-4 shrink-0 text-brand" />
                <span className="min-w-0">
                  <span className="block text-xs font-bold">
                    {i + 1}. {title}
                  </span>
                  <span className="block truncate text-[10px] text-mute">{hint}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* ---------- 올린 사진 ---------- */
        <div className="grid grid-cols-2 gap-3">
          {files.map((f, i) => (
            <div key={f.url}>
              <div
                className={cn("relative aspect-[4/3] overflow-hidden rounded-xl bg-field", phase === "ready" && "cursor-pointer ring-2 ring-brand/60 ring-offset-2")}
                onClick={() => phase === "ready" && scan(files)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={f.name} className={cn("h-full w-full object-cover transition", phase === "uploading" && f.progress < 100 && "opacity-50 blur-[1px]")} />
                {phase === "uploading" && f.progress < 100 && (
                  <div className="absolute inset-0 grid place-items-center">
                    <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-brand shadow">{Math.floor(f.progress)}%</span>
                  </div>
                )}
                {phase === "scanning" && (
                  <div className="absolute inset-0 bg-brand/20">
                    <div className="animate-scan absolute inset-x-0 h-[3px] bg-brand shadow-[0_0_14px_3px_rgba(242,111,48,.7)]" style={{ animationDelay: `${i * 0.4}s` }} />
                  </div>
                )}
                {(phase === "done" || phase === "ready" || (phase === "uploading" && f.progress >= 100)) && (
                  <CheckCircle2 className="absolute right-2 top-2 h-5 w-5 rounded-full bg-white text-[#18a869]" />
                )}
              </div>
              <p className="mt-1.5 text-xs font-bold text-[#57524f]">
                {i + 1}. {SLOTS[i]?.title}
              </p>
            </div>
          ))}
          {files.length === 1 && (
            <div className="grid aspect-[4/3] place-items-center rounded-xl border-2 border-dashed border-line text-center text-[11px] text-mute">
              시스템 정보 사진 없음
            </div>
          )}
        </div>
      )}

      {/* ---------- 진행 상황 ---------- */}
      {phase === "uploading" && (
        <ul className="space-y-2">
          {files.map((f) => (
            <li key={f.url} className="rounded-xl border border-line px-3 py-2.5">
              <div className="flex items-center gap-2 text-xs">
                <FileImage className="h-4 w-4 shrink-0 text-brand" />
                <span className="min-w-0 flex-1 truncate font-semibold">{f.name}</span>
                <span className="shrink-0 text-mute">
                  {sizeText((f.size * f.progress) / 100)} / {sizeText(f.size)}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-field">
                <div className="bg-brand-gradient h-full rounded-full transition-[width] duration-100" style={{ width: `${f.progress}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {phase === "scanning" && (
        <div className="space-y-2">
          {["업로드 완료", "모델코드 찾는 중", "사양 항목 읽는 중", "DB 모델과 비교하는 중"].map((t, i) => (
            <div
              key={t}
              className={cn("flex h-9 items-center gap-2 rounded-lg px-3 text-xs", i === 0 ? "bg-[#e8f8f0] font-semibold text-[#18a869]" : "animate-pulse bg-field text-mute")}
              style={{ animationDelay: `${i * 0.2}s` }}
            >
              {i === 0 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ScanLine className="h-3.5 w-3.5" />}
              {t}
              {i > 0 && "..."}
            </div>
          ))}
        </div>
      )}

      {/* ---------- 버튼 ---------- */}
      {phase === "idle" && (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button
            onClick={() => inputRef.current?.click()}
            className="bg-brand-gradient flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl text-[15px] font-bold text-white shadow-lg shadow-brand/25 transition hover:brightness-110"
          >
            <ImagePlus className="h-4 w-4" /> 사진 넣기
          </button>
          <button
            onClick={pickSample}
            className="flex h-12 cursor-pointer items-center gap-1.5 rounded-xl border border-line px-4 text-sm font-bold text-[#57524f] transition hover:border-brand hover:text-brand"
            title="준비된 샘플 사진 2장으로 시연"
          >
            <Sparkles className="h-4 w-4" /> 샘플로 시연
          </button>
        </div>
      )}
      {busy && (
        <div className="flex h-12 items-center justify-center gap-2 rounded-xl bg-field text-sm font-bold text-brand">
          {phase === "uploading" ? <CloudUpload className="h-4 w-4 animate-bounce" /> : <ScanLine className="h-4 w-4 animate-pulse" />}
          {phase === "uploading" ? `사진 ${files.length}장 업로드 중...` : "사진에서 정보 읽는 중..."}
        </div>
      )}
      {phase === "ready" && (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button
            onClick={() => scan(files)}
            className="bg-brand-gradient flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl text-[15px] font-bold text-white shadow-lg shadow-brand/25 transition hover:brightness-110"
          >
            <ScanSearch className="h-4 w-4" /> 스캔 시작
          </button>
          <button
            onClick={reset}
            className="flex h-12 cursor-pointer items-center gap-1.5 rounded-xl border border-line px-4 text-sm font-bold text-[#57524f] transition hover:border-brand hover:text-brand"
          >
            <RotateCcw className="h-4 w-4" /> 다시 고르기
          </button>
        </div>
      )}
      {phase === "picking" && (
        <button
          onClick={reset}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line text-sm font-bold text-[#57524f] transition hover:border-brand hover:text-brand"
        >
          <RotateCcw className="h-4 w-4" /> 취소
        </button>
      )}
      {phase === "done" && (
        <button
          onClick={reset}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line text-sm font-bold text-[#57524f] transition hover:border-brand hover:text-brand"
        >
          <RotateCcw className="h-4 w-4" /> 다른 사진 올리기
        </button>
      )}

      {phase === "done" && result && <ResultView result={result} />}
    </div>
  );
}

function ResultView({ result }: { result: OcrResult }) {
  return (
    <div className="space-y-3">
      {result.match ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#18a869]/30 bg-[#e8f8f0] px-3.5 py-3">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#18a869]" />
          <div className="text-xs leading-5">
            <p className="font-bold text-[#11804f]">
              {result.match.label} <code className="ml-1">{result.match.modelCode}</code>
            </p>
            <p className="text-[#3c7a5c]">DB에서 찾았어요 · 사양표에 자동으로 채웠어요 (신뢰도 {(result.confidence * 100).toFixed(0)}%)</p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-[#fff4e0] px-3.5 py-3 text-xs font-semibold text-[#c77700]">DB에서 모델을 찾지 못했어요.</div>
      )}

      <div>
        <p className="mb-2 text-xs font-bold text-[#373536]">읽어낸 정보</p>
        <dl className="divide-y divide-line overflow-hidden rounded-xl border border-line text-xs">
          {result.fields.map((f) => (
            <div key={f.key} className="grid grid-cols-[64px_1fr_auto] items-center gap-2 px-3 py-2">
              <dt className="text-mute">{f.label}</dt>
              <dd className="font-semibold">{f.key === "ramGB" ? `${f.value}GB` : f.value}</dd>
              <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold", SOURCE_STYLE[f.source])}>{f.source === "label" ? "라벨" : "시스템"}</span>
            </div>
          ))}
        </dl>
      </div>

      {result.warnings.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-[#373536]">확인 필요 {result.warnings.length}건</p>
          {result.warnings.map((w) => (
            <p key={w} className="flex gap-2 rounded-lg bg-[#fff8eb] px-3 py-2 text-xs leading-5 text-[#8a5a00]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f5a524]" />
              {w}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
