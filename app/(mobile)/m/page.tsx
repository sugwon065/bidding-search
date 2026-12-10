"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, ExternalLink, FileText, Loader2, Minus, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { ReportBuilder } from "@/components/report-builder";
import { LookupProgress, withLookupDelay } from "@/components/lookup-progress";
import { Chip } from "@/components/ui";
import { PhotoPanel } from "@/components/photo-panel";
import { PriceChart } from "@/components/price-chart";
import { CATEGORY_TRAITS, optionSummary, type AssetModel } from "@/data/models";
import { CONDITION_KEYS, CONDITIONS, OS_LICENSE, SOURCE_KEYS, SOURCE_META, conditionLabel, type Condition, type OsLicense, type PriceQuery, type PriceResult } from "@/lib/pricing";
import type { OcrResult } from "@/lib/ocr";
import { toast, type JobItem } from "@/lib/client-store";
import { cn, won } from "@/lib/utils";
import { queryToParams } from "@/lib/query";

type ModelItem = Omit<AssetModel, "options"> & { options: Omit<AssetModel["options"][number], "launchPrice" | "companyPrices" | "webListings">[] };
type Step = "photo" | "condition" | "result";

/** 좁은 화면용 OS 라이선스 짧은 이름 */
const OS_SHORT: Record<OsLicense, string> = { genuine: "정품 인증", unactivated: "미인증", none: "없음" };

const STEPS: { key: Step; label: string }[] = [
  { key: "photo", label: "사진" },
  { key: "condition", label: "조건" },
  { key: "result", label: "시세" },
];

/** 모바일: 사진으로 찾기 → 세부 조건 → 시세 결과 */
export default function MobilePage() {
  const [models, setModels] = useState<ModelItem[]>([]);
  const [step, setStep] = useState<Step>("photo");
  const [photoKey, setPhotoKey] = useState(0); // 사진 영역 초기화용
  const [match, setMatch] = useState<OcrResult["match"]>();

  const [condition, setCondition] = useState<Condition>("1");
  const [acc, setAcc] = useState({ main: true, box: true, manual: true });
  const [os, setOs] = useState<OsLicense>("genuine");
  const [quantity, setQuantity] = useState(1);

  const [result, setResult] = useState<PriceResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [building, setBuilding] = useState(false);

  useEffect(() => {
    fetch("/api/models")
      .then((r) => r.json())
      .then((d: { models: ModelItem[] }) => setModels(d.models));
  }, []);

  const model = match && models.find((m) => m.id === match.modelId);
  const option = model?.options.find((o) => o.id === match?.optionId) ?? model?.options[0];
  const traits = model ? CATEGORY_TRAITS[model.category] : CATEGORY_TRAITS["노트북"];
  const ramGB = match?.ramGB && match.ramGB !== option?.ramGB ? match.ramGB : undefined;

  const onRecognized = (r: OcrResult) => {
    if (!r.match || !models.some((m) => m.id === r.match!.modelId)) {
      setMatch(undefined);
      return toast("모델을 찾지 못했어요. 라벨이 잘 보이게 다시 찍어주세요");
    }
    setMatch(r.match);
    toast(`인식 완료: ${r.match.label}`);
  };

  const newPhoto = () => {
    setMatch(undefined);
    setResult(null);
    setCondition("1");
    setAcc({ main: true, box: true, manual: true });
    setOs("genuine");
    setQuantity(1);
    setPhotoKey((k) => k + 1);
    setStep("photo");
    window.scrollTo({ top: 0 });
  };

  const lookup = async () => {
    if (!model || !option) return;
    const q: PriceQuery = { modelId: model.id, optionId: option.id, condition, accessories: acc, os: traits.hasOs ? os : "genuine", ramGB, quantity };
    setLoading(true);
    const { res, body } = await withLookupDelay(
      fetch("/api/price", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(q) }).then(async (res) => ({
        res,
        body: await res.json(),
      })),
      true,
    );
    setLoading(false);
    if (!res.ok) return toast(body.error ?? "조회에 실패했어요");
    setResult(body as PriceResult);
    setStep("result");
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      <Stepper step={step} />
      {loading && <LookupProgress overlay title={model ? `${model.brand} ${model.name} ${model.modelCode}` : undefined} />}

      {/* ---------- 1. 사진 ---------- */}
      <section className={cn(step !== "photo" && "hidden")}>
        <h1 className="mt-4 text-[24px] font-extrabold leading-tight tracking-tight">
          사진으로 <span className="text-brand-gradient">시세 찾기</span>
        </h1>
        <p className="mt-1.5 text-sm text-sub">제품 라벨과 시스템 정보 화면을 찍어 올려주세요.</p>
        <div className="mt-4 rounded-3xl bg-white p-4 text-ink shadow-float">
          <PhotoPanel key={photoKey} onRecognized={onRecognized} touch />
        </div>
        {match && (
          <BottomBar>
            <button onClick={() => setStep("condition")} className={primaryBtn}>
              이 모델로 조건 입력 <ArrowRight className="h-5 w-5" />
            </button>
          </BottomBar>
        )}
      </section>

      {/* ---------- 2. 조건 ---------- */}
      {step === "condition" && model && option && (
        <section>
          <ModelSummary model={model} spec={optionSummary({ ...option, ramGB: ramGB ?? option.ramGB })} ramChanged={!!ramGB} />

          <div className="mt-3 space-y-5 rounded-3xl bg-white p-4 text-ink shadow-float">
            <Field label="상태 등급" hint={CONDITIONS[condition].desc}>
              <div className="grid grid-cols-5 gap-1.5">
                {CONDITION_KEYS.map((c) => (
                  <Chip key={c} active={condition === c} onClick={() => setCondition(c)} className="px-0 py-3 text-base font-extrabold">
                    {c}
                  </Chip>
                ))}
              </div>
              <p className="mt-1.5 flex justify-between text-[11px] text-mute">
                <span>← 상태 좋음</span>
                <span>부품용 →</span>
              </p>
            </Field>

            <Field label="구성품" hint="빠진 것은 눌러서 해제">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["main", traits.accessory],
                    ["box", "박스"],
                    ["manual", "설명서"],
                  ] as const
                ).map(([k, label]) => (
                  <Chip key={k} active={acc[k]} onClick={() => setAcc((a) => ({ ...a, [k]: !a[k] }))} className="truncate px-1 text-[13px]">
                    {label}
                  </Chip>
                ))}
              </div>
            </Field>

            {traits.hasOs && (
              <Field label="OS 라이선스">
                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.keys(OS_LICENSE) as OsLicense[]).map((k) => (
                    <Chip key={k} active={os === k} onClick={() => setOs(k)} className="truncate px-1 text-[13px]">
                      {OS_SHORT[k]}
                    </Chip>
                  ))}
                </div>
              </Field>
            )}

            <Field label="수량">
              <div className="flex items-center rounded-xl border border-line bg-field">
                <button className="cursor-pointer p-3.5 text-mute" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  inputMode="numeric"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1))}
                  className="w-full bg-transparent text-center text-lg font-extrabold outline-none"
                />
                <span className="pr-1 text-sm text-mute">대</span>
                <button className="cursor-pointer p-3.5 text-mute" onClick={() => setQuantity((q) => q + 1)}>
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </Field>
          </div>

          <BottomBar>
            <button onClick={() => setStep("photo")} className={ghostBtn} aria-label="사진으로 돌아가기">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button onClick={lookup} disabled={loading} className={primaryBtn}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>시세 조회 <ArrowRight className="h-5 w-5" /></>}
            </button>
          </BottomBar>
        </section>
      )}

      {/* ---------- 3. 결과 ---------- */}
      {step === "result" && result && (
        <section className="space-y-3">
          <PriceCard result={result} />
          <SourcesCard result={result} />
          <TrendCard result={result} />
          <HistoryCard result={result} />

          <BottomBar>
            <button onClick={() => setStep("condition")} className={cn(ghostBtn, "w-auto px-4 text-sm font-bold")}>
              조건 수정
            </button>
            <button onClick={() => setBuilding(true)} className={primaryBtn}>
              <FileText className="h-5 w-5" /> 보고서
            </button>
            <button onClick={newPhoto} className={ghostBtn} aria-label="새 사진으로 찾기" title="새 사진으로 찾기">
              <Camera className="h-5 w-5" />
            </button>
          </BottomBar>
          {building && <ReportBuilder item={toJobItem(result)} title={`${result.model.brand} ${result.model.name} ${result.model.modelCode} 시세 보고서`} to="/m/report" dashboard={queryToParams(result.query)} />}
        </section>
      )}
    </>
  );
}

/* ================================================================ 조각들 */

const primaryBtn =
  "bg-brand-gradient flex h-14 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl text-base font-extrabold text-white shadow-lg shadow-brand/30 disabled:opacity-60";
const ghostBtn = "grid h-14 w-14 shrink-0 cursor-pointer place-items-center rounded-2xl border border-line bg-white text-ink";

function Stepper({ step }: { step: Step }) {
  const idx = STEPS.findIndex((s) => s.key === step);
  return (
    <ol className="mt-2 flex items-center gap-2 text-xs font-bold">
      {STEPS.map((s, i) => (
        <li key={s.key} className="flex flex-1 items-center gap-2">
          <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full", i <= idx ? "bg-brand-gradient text-white" : "bg-line text-mute")}>{i + 1}</span>
          <span className={i <= idx ? "text-ink" : "text-mute"}>{s.label}</span>
          {i < STEPS.length - 1 && <span className={cn("h-px flex-1", i < idx ? "bg-brand" : "bg-line")} />}
        </li>
      ))}
    </ol>
  );
}

function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-line bg-white/92 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-lg">
      {children}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="shrink-0 text-sm font-bold text-[#373536]">{label}</span>
        {hint && <span className="truncate text-[11px] text-mute">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function ModelSummary({ model, spec, ramChanged }: { model: ModelItem; spec: string; ramChanged: boolean }) {
  return (
    <div className="mt-4 rounded-3xl border border-line bg-white p-4 shadow-float">
      <p className="text-[11px] font-semibold text-sub">사진으로 찾은 모델</p>
      <p className="mt-1 text-lg font-extrabold leading-snug">
        {model.brand} {model.name}
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-sub">
        <code className="rounded bg-brand-soft px-1.5 py-0.5 font-bold text-[#f26f30]">{model.modelCode}</code>
        {spec}
        {ramChanged && <span className="rounded bg-[#fff4e0] px-1.5 py-0.5 font-bold text-[#c77700]">RAM 사진 기준 적용</span>}
      </p>
    </div>
  );
}

function PriceCard({ result }: { result: PriceResult }) {
  const { model, query, primary } = result;
  return (
    <div className="bg-brand-gradient relative mt-4 overflow-hidden rounded-3xl p-5 text-white shadow-float">
      <span className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10" />
      <p className="text-sm font-semibold text-[#ffe7d9]">예상 매입 단가</p>
      <p className="mt-1.5 text-[34px] font-extrabold leading-none tracking-tight">{won(result.unit)}</p>
      <p className="mt-2 text-xs text-[#ffe7d9]">
        × {query.quantity.toLocaleString()}대 = <b className="text-sm text-white">{won(result.total)}</b>
      </p>

      <dl className="mt-4 space-y-1 border-t border-white/20 pt-3 text-[13px]">
        {(
          [
            ["모델명", `${model.brand} ${model.name}`],
            ["모델코드", model.modelCode],
            ["등급", conditionLabel(query.condition)],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="grid grid-cols-[60px_1fr] items-baseline gap-2">
            <dt className="text-[11px] font-semibold text-[#ffd2b8]">{k}</dt>
            <dd className="truncate font-bold">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 rounded-2xl bg-white/14 p-3">
        <p className="text-[11px] font-semibold text-[#ffd2b8]">시세 계산 기준</p>
        <p className="mt-1 flex items-center justify-between gap-2 text-[13px] font-extrabold">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full ring-2 ring-white" style={{ background: SOURCE_META[primary].color }} />
            {SOURCE_META[primary].label}
            {primary === "company" && <span className="text-[11px] font-semibold text-[#ffd2b8]">최근 월</span>}
          </span>
          {won(result.base)}
        </p>
        <p className="mt-1.5 text-[11px] leading-4 text-[#ffe3d2]">
          {result.adjustments.length === 0 ? "보정 없음 · 기준가 그대로" : `보정 ${result.adjustments.length}건: ${result.adjustments.map((x) => x.label).join(", ")}`}
        </p>
      </div>
    </div>
  );
}

function WhiteCard({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-white p-4 text-ink shadow-float">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-extrabold">{title}</h3>
        {right}
      </div>
      {children}
    </div>
  );
}

function SourcesCard({ result }: { result: PriceResult }) {
  const { sources, primary, model } = result;
  const q = encodeURIComponent(model.modelCode);
  // 웹 시세 근거: 중고 매물(번개장터) · 신품가 참고(다나와)
  const webLinks = [
    { label: "번개장터 매물", href: `https://m.bunjang.co.kr/search/products?q=${q}` },
    { label: "다나와 신품가", href: `https://search.danawa.com/dsearch.php?query=${q}` },
  ];
  const all = SOURCE_KEYS.flatMap((k) => (sources[k] ? [sources[k]!.low, sources[k]!.high] : []));
  const min = Math.min(...all);
  const max = Math.max(...all);
  const pos = (v: number) => (max === min ? 50 : ((v - min) / (max - min)) * 100);

  return (
    <WhiteCard title="출처별 시세" right={<span className="text-[11px] text-mute">최저 · 중앙 · 최고</span>}>
      <div className="space-y-2.5">
        {SOURCE_KEYS.map((k) => {
          const s = sources[k];
          const color = SOURCE_META[k].color;
          const isPrimary = k === primary;
          return (
            <div key={k} className={cn("rounded-2xl border-2 p-3", !isPrimary && "border-line", !s && "opacity-55")} style={isPrimary ? { borderColor: color } : undefined}>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: `${color}1f`, color }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
                  {SOURCE_META[k].label}
                </span>
                {s ? (
                  <span className="text-lg font-extrabold">
                    <span className="mr-1 text-[11px] font-semibold text-mute">중앙</span>
                    {won(s.median)}
                  </span>
                ) : (
                  <span className="text-xs text-mute">{k === "company" ? "사내 거래 이력 없음" : "웹 매물 없음"}</span>
                )}
              </div>
              {s && (
                <>
                  <div className="relative mt-3 h-2 rounded-full bg-field">
                    <span className="absolute inset-y-0 rounded-full opacity-35" style={{ left: `${pos(s.low)}%`, width: `${Math.max(2, pos(s.high) - pos(s.low))}%`, background: color }} />
                    <span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow" style={{ left: `${pos(s.median)}%`, background: color }} />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px]">
                    <span className="text-mute">
                      최저 <b className="text-ink">{won(s.low)}</b>
                    </span>
                    <span className="text-mute">
                      최고 <b className="text-ink">{won(s.high)}</b>
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-[11px] text-mute">
                    {isPrimary && <b style={{ color }}>기준가 · </b>}
                    {s.note}
                  </p>
                  {k === "web" && (
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      {webLinks.map((l) => (
                        <a
                          key={l.label}
                          href={l.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-xs font-bold text-ink active:bg-field"
                        >
                          {l.label} <ExternalLink className="h-3.5 w-3.5 text-brand" />
                        </a>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </WhiteCard>
  );
}

function TrendCard({ result }: { result: PriceResult }) {
  return (
    <WhiteCard
      title="최근 6개월 시세 추이"
      right={
        result.change !== undefined ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
              result.change >= 0 ? "bg-[#1fbf7a]/12 text-[#18a869]" : "bg-[#ef5b7a]/12 text-[#e0405f]",
            )}
          >
            {result.change >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            전월 대비 {result.change >= 0 ? "+" : ""}
            {result.change.toFixed(1)}%
          </span>
        ) : (
          <span className="text-[11px] text-mute">추정 추이</span>
        )
      }
    >
      <PriceChart data={result.trend} height={170} />
    </WhiteCard>
  );
}

function HistoryCard({ result }: { result: PriceResult }) {
  if (result.history.length === 0)
    return (
      <WhiteCard title="최근 거래 이력">
        <p className="rounded-2xl bg-field py-6 text-center text-sm text-mute">이 옵션은 사내 거래 이력이 없어요</p>
      </WhiteCard>
    );
  const avg = result.history.reduce((s, t) => s + t.unit, 0) / result.history.length;
  return (
    <WhiteCard title="최근 거래 이력" right={<span className="text-[11px] text-mute">사내 거래 {result.history.length}건</span>}>
      <ul className="divide-y divide-line">
        {result.history.map((t) => (
          <li key={t.date} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold">{t.title}</p>
              <p className="mt-0.5 text-[11px] text-mute">
                {t.date} · {conditionLabel(t.condition)} · {t.quantity}대
              </p>
            </div>
            <span className="shrink-0 text-sm font-extrabold">{won(t.unit)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center justify-between rounded-xl bg-field px-3 py-2 text-xs">
        <span className="text-mute">평균 매입 단가</span>
        <span className="font-extrabold">{won(Math.round(avg / 1000) * 1000)}</span>
      </div>
    </WhiteCard>
  );
}


/** 지금 보고 있는 시세 한 건 → 보고서 항목 */
function toJobItem(r: PriceResult): JobItem {
  const { model, option, query } = r;
  return {
    modelId: model.id,
    label: `${model.brand} ${model.name}`,
    category: model.category,
    spec: optionSummary({ ...option, ramGB: query.ramGB ?? option.ramGB, storage: query.storage ?? option.storage }),
    modelCode: model.modelCode,
    condition: query.condition,
    notes: r.notes,
    quantity: query.quantity,
    primary: r.primary,
    unit: r.unit,
    low: r.low,
    high: r.high,
    total: r.total,
  };
}
