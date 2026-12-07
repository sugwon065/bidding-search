"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Camera, Check, List, Minus, PackageSearch, Pencil, Plus, RotateCcw, Search, ShoppingBasket } from "lucide-react";
import { Chip, Label, fieldClass } from "@/components/ui";
import { PhotoPanel } from "@/components/photo-panel";
import { CATEGORIES, CATEGORY_TRAITS, optionSummary, storageLabel, type AssetModel, type Category, type StorageType } from "@/data/models";
import { CONDITION_KEYS, CONDITIONS, OS_LICENSE, type Condition, type OsLicense, type PriceQuery } from "@/lib/pricing";
import { paramsToQuery, queryToParams } from "@/lib/query";
import type { OcrResult } from "@/lib/ocr";
import { toast, useBasket } from "@/lib/client-store";
import { cn } from "@/lib/utils";

/** /api/models 응답 (가격 제외) */
type ModelItem = Omit<AssetModel, "options"> & { options: Omit<AssetModel["options"][number], "launchPrice" | "companyPrices" | "webListings">[] };

const RAM_CHOICES = { default: [4, 8, 16, 32, 64], 서버: [32, 64, 128, 256, 512] };
const STORAGE_CHOICES = { default: [128, 256, 512, 1000, 2000], 서버: [600, 1200, 2400, 4800, 9600] };

export default function SearchPage() {
  const router = useRouter();
  const params = useSearchParams();
  const basket = useBasket();
  // "조건 수정"으로 돌아왔을 때 이전 조건을 채워 넣습니다.
  const [initial] = useState<PriceQuery | null>(() => paramsToQuery(params));

  const [models, setModels] = useState<ModelItem[]>([]);
  const [tab, setTab] = useState<"list" | "photo">("list");
  const [categoryState, setCategory] = useState<Category | null>(null);
  const [brand, setBrand] = useState("전체");
  const [keyword, setKeyword] = useState("");

  const [modelId, setModelId] = useState(initial?.modelId ?? "");
  const [optionId, setOptionId] = useState(initial?.optionId ?? "");
  const [condition, setCondition] = useState<Condition>(initial?.condition ?? "1");
  const [acc, setAcc] = useState(initial?.accessories ?? { main: true, box: true, manual: true });
  const [os, setOs] = useState<OsLicense>(initial?.os ?? "genuine");
  const [editing, setEditing] = useState<"ram" | "storage" | "os" | null>(null);
  const [ram, setRam] = useState<number | undefined>(initial?.ramGB);
  const [storage, setStorage] = useState<{ gb: number; type: StorageType } | undefined>(initial?.storage);
  const [quantity, setQuantity] = useState(initial?.quantity ?? 1);

  useEffect(() => {
    fetch("/api/models")
      .then((r) => r.json())
      .then((d: { models: ModelItem[] }) => setModels(d.models));
  }, []);

  const model = models.find((m) => m.id === modelId);
  const option = model?.options.find((o) => o.id === optionId) ?? model?.options[0];
  const category: Category = categoryState ?? model?.category ?? "노트북";
  const traits = CATEGORY_TRAITS[category];
  const isServer = model?.category === "서버";

  const inCategory = models.filter((m) => m.category === category);
  const brands = ["전체", ...new Set(inCategory.map((m) => m.brand))];
  const kw = keyword.trim().toLowerCase();
  const visible = inCategory.filter(
    (m) => (brand === "전체" || m.brand === brand) && (!kw || `${m.brand} ${m.name} ${m.modelCode}`.toLowerCase().includes(kw)),
  );

  const selectModel = (m: ModelItem, oid?: string) => {
    setModelId(m.id);
    setOptionId(oid ?? m.options[0].id);
    resetSpec();
  };
  const resetSpec = () => {
    setEditing(null);
    setRam(undefined);
    setStorage(undefined);
  };

  /** 사진에서 읽은 정보로 모델·사양을 자동으로 채웁니다 (결과는 사진 탭에 그대로 남겨 둠). */
  const onRecognized = (r: OcrResult) => {
    const m = r.match && models.find((x) => x.id === r.match!.modelId);
    if (!r.match || !m) return toast("모델을 찾지 못했어요. 목록에서 골라주세요");
    setCategory(m.category);
    setBrand("전체");
    setKeyword("");
    selectModel(m, r.match.optionId);
    if (r.match.ramGB) setRam(r.match.ramGB);
    toast(`인식 완료: ${r.match.label} (${r.match.modelCode})`);
  };

  const submit = () => {
    if (!model || !option) return toast("모델을 먼저 선택해 주세요");
    const q: PriceQuery = {
      modelId: model.id,
      optionId: option.id,
      condition,
      accessories: acc,
      os: traits.hasOs ? os : "genuine",
      ramGB: ram && ram !== option.ramGB ? ram : undefined,
      storage:
        storage && option.storage && (storage.gb !== option.storage.gb || storage.type !== option.storage.type) ? storage : undefined,
      quantity,
    };
    router.push(`/dashboard?${queryToParams(q)}`);
  };

  const ramValue = ram ?? option?.ramGB;
  const storageValue = storage ?? option?.storage;

  return (
    <div className="flex h-full flex-col">
      <section className="mt-2 flex shrink-0 items-end justify-between">
        <div>
          <h1 className="text-[36px] font-extrabold tracking-[-0.03em]">시세 검색</h1>
          <p className="mt-2 text-sub">모델을 찾고 세부 조건을 고른 뒤 조회하면 시세 대시보드로 이동해요.</p>
        </div>
        {basket.length > 0 && (
          <span className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold">
            <ShoppingBasket className="h-4 w-4 text-[#f26f30]" /> 보고서 작성 중 {basket.length}건
          </span>
        )}
      </section>

      <div className="mt-6 grid min-h-0 flex-1 grid-cols-[minmax(340px,1fr)_minmax(360px,1.1fr)_minmax(380px,1.1fr)] gap-6">
        {/* ===== ① 모델 찾기 ===== */}
        <Panel step={1} title="모델 찾기">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-field p-1">
            {[
              { key: "list", icon: List, label: "목록에서 찾기" },
              { key: "photo", icon: Camera, label: "사진 인식" },
            ].map(({ key, icon: Icon, label }) => (
              <button
                key={key}
                onClick={() => setTab(key as typeof tab)}
                className={cn(
                  "flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition",
                  tab === key ? "bg-white text-ink shadow-sm" : "text-mute hover:text-ink",
                )}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>

          {tab === "photo" ? (
            <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
              <PhotoPanel onRecognized={onRecognized} />
            </div>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-4 gap-1.5">
                {CATEGORIES.map((c) => (
                  <Chip key={c} active={category === c} className="px-2" onClick={() => { setCategory(c); setBrand("전체"); }}>
                    {c}
                  </Chip>
                ))}
              </div>
              <div className="relative mt-3">
                <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
                <input className={cn(fieldClass, "py-3 pl-11")} placeholder="모델명 또는 모델코드" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {brands.map((b) => (
                  <button
                    key={b}
                    onClick={() => setBrand(b)}
                    className={cn(
                      "cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition",
                      brand === b ? "bg-ink text-white" : "bg-field text-[#57524f] hover:bg-line",
                    )}
                  >
                    {b}
                  </button>
                ))}
              </div>
              <div className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                {visible.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => selectModel(m)}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition",
                      modelId === m.id ? "border-brand bg-[#fff1e8] ring-4 ring-brand/10" : "border-line hover:border-brand/50",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-bold">
                        {m.brand} {m.name}
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 text-xs text-mute">
                        <code className="rounded bg-field px-1.5 py-0.5 font-semibold text-[#57524f]">{m.modelCode}</code>
                        {m.year}년{m.options.length > 1 && ` · 옵션 ${m.options.length}개`}
                      </span>
                    </span>
                    {modelId === m.id && <Check className="h-5 w-5 shrink-0 text-brand" />}
                  </button>
                ))}
                {visible.length === 0 && <p className="py-10 text-center text-sm text-mute">조건에 맞는 모델이 없어요.</p>}
              </div>
            </>
          )}
        </Panel>

        {/* ===== ② 사양 확인 ===== */}
        <Panel step={2} title="사양 확인" hint={model ? "실물이 다르면 [변경]을 눌러 수정" : undefined}>
          {!model || !option ? (
            <Placeholder icon={<PackageSearch className="h-8 w-8" />} text="왼쪽에서 모델을 선택하세요" />
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <p className="text-xs font-semibold text-mute">
                {model.category} · {model.brand}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight">{model.name}</h2>

              {model.options.length > 1 && (
                <div className="mt-5">
                  <Label hint={`${model.options.length}개`}>사양 옵션</Label>
                  <div className="space-y-2">
                    {model.options.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => { setOptionId(o.id); resetSpec(); }}
                        className={cn(
                          "flex w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
                          option.id === o.id ? "border-brand bg-[#fff1e8] font-bold" : "border-line hover:border-brand/50",
                        )}
                      >
                        <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2", option.id === o.id ? "border-brand" : "border-line")}>
                          {option.id === o.id && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
                        </span>
                        {optionSummary(o)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <Label>기본 사양</Label>
                <dl className="divide-y divide-line overflow-hidden rounded-2xl border border-line text-sm">
                  <SpecRow label="제조사" value={model.brand} />
                  <SpecRow label="모델명" value={model.name} />
                  <SpecRow label="모델코드" value={<code className="font-bold text-brand">{model.modelCode}</code>} />
                  <SpecRow label="출시연도" value={`${model.year}년`} />
                  {option.cpu && (
                    <SpecRow
                      label="CPU"
                      value={
                        <span>
                          {option.cpu.model}
                          {option.cpu.count && option.cpu.count > 1 ? ` ×${option.cpu.count}` : ""}
                          <span className="mt-1.5 flex flex-wrap gap-1">
                            {[option.cpu.family, option.cpu.gen && `${option.cpu.gen}세대`, option.cpu.suffix && `${option.cpu.suffix}`].filter(Boolean).map((t) => (
                              <span key={String(t)} className="rounded-md bg-[#fff1e8] px-1.5 py-0.5 text-[11px] font-bold text-brand">
                                {t}
                              </span>
                            ))}
                          </span>
                        </span>
                      }
                    />
                  )}
                  {option.ramGB && (
                    <EditableRow
                      label="RAM"
                      value={`${option.ramGB}GB`}
                      changed={ramValue !== option.ramGB ? `${ramValue}GB` : undefined}
                      open={editing === "ram"}
                      onToggle={() => setEditing(editing === "ram" ? null : "ram")}
                      onReset={() => setRam(undefined)}
                    >
                      <div className="flex flex-wrap gap-1.5">
                        {(isServer ? RAM_CHOICES.서버 : RAM_CHOICES.default).map((v) => (
                          <SmallChip key={v} active={ramValue === v} base={option.ramGB === v} onClick={() => setRam(v)}>
                            {v}GB
                          </SmallChip>
                        ))}
                      </div>
                    </EditableRow>
                  )}
                  {option.storage && storageValue && (
                    <EditableRow
                      label="저장장치"
                      value={storageLabel(option.storage)}
                      changed={storageLabel(storageValue) !== storageLabel(option.storage) ? storageLabel(storageValue) : undefined}
                      open={editing === "storage"}
                      onToggle={() => setEditing(editing === "storage" ? null : "storage")}
                      onReset={() => setStorage(undefined)}
                    >
                      <div className="flex gap-1.5">
                        {(["SSD", "HDD"] as const).map((t) => (
                          <SmallChip key={t} active={storageValue.type === t} base={option.storage!.type === t} onClick={() => setStorage({ gb: storageValue.gb, type: t })}>
                            {t}
                          </SmallChip>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(isServer ? STORAGE_CHOICES.서버 : STORAGE_CHOICES.default).map((v) => (
                          <SmallChip key={v} active={storageValue.gb === v} base={option.storage!.gb === v} onClick={() => setStorage({ gb: v, type: storageValue.type })}>
                            {v >= 1000 ? `${v / 1000}TB` : `${v}GB`}
                          </SmallChip>
                        ))}
                      </div>
                    </EditableRow>
                  )}
                  {option.gpu && <SpecRow label="GPU" value={option.gpu} />}
                  {model.display && <SpecRow label="화면" value={model.display} />}
                  {option.os &&
                    (traits.hasOs ? (
                      <EditableRow
                        label="OS"
                        value={option.os}
                        changed={os !== "genuine" ? `${option.os} · ${OS_LICENSE[os].label}` : undefined}
                        open={editing === "os"}
                        onToggle={() => setEditing(editing === "os" ? null : "os")}
                        onReset={() => setOs("genuine")}
                      >
                        <p className="text-xs text-mute">라이선스 상태</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(Object.keys(OS_LICENSE) as OsLicense[]).map((k) => (
                            <SmallChip key={k} active={os === k} base={k === "genuine"} onClick={() => setOs(k)}>
                              {OS_LICENSE[k].label}
                            </SmallChip>
                          ))}
                        </div>
                      </EditableRow>
                    ) : (
                      <SpecRow label="OS" value={option.os} />
                    ))}
                </dl>
              </div>
            </div>
          )}
        </Panel>

        {/* ===== ③ 세부 조건 ===== */}
        <Panel step={3} title="세부 조건">
          <div className={cn("min-h-0 flex-1 space-y-6 overflow-y-auto pr-1", !model && "pointer-events-none opacity-40")}>
            <div>
              <Label hint={CONDITIONS[condition].desc}>상태 등급</Label>
              <div className="grid grid-cols-5 gap-1.5">
                {CONDITION_KEYS.map((c) => (
                  <Chip key={c} active={condition === c} onClick={() => setCondition(c)} className="px-0 text-base font-extrabold" title={CONDITIONS[c].desc}>
                    {c}
                  </Chip>
                ))}
              </div>
              <div className="mt-2 flex justify-between px-1 text-[11px] font-semibold text-mute">
                <span>← 상태 좋음</span>
                <span>부품용 →</span>
              </div>
            </div>

            <div>
              <Label hint="빠진 구성품은 선택 해제">구성품</Label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ["main", traits.accessory],
                  ["box", "박스"],
                  ["manual", "설명서"],
                ] as const).map(([k, label]) => (
                  <Chip key={k} active={acc[k]} onClick={() => setAcc((a) => ({ ...a, [k]: !a[k] }))} className="flex items-center justify-center gap-1.5 px-2">
                    {acc[k] && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    {label}
                  </Chip>
                ))}
              </div>
            </div>

            <div>
              <Label>수량</Label>
              <div className="flex items-center rounded-xl border border-line bg-field">
                <button className="cursor-pointer p-3.5 text-mute hover:text-ink" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  className="w-full bg-transparent text-center text-[15px] font-bold outline-none"
                  value={quantity}
                  inputMode="numeric"
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1))}
                />
                <span className="pr-2 text-sm text-mute">대</span>
                <button className="cursor-pointer p-3.5 text-mute hover:text-ink" onClick={() => setQuantity((q) => q + 1)}>
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <p className={cn("mb-3 truncate text-xs", model?.dummy ? "font-semibold text-brand" : "text-mute")}>
              {model?.dummy
                ? "시연용 더미 모델이에요 · 시세 조회는 갤럭시북3 NT750XFT만 돼요"
                : model && option ? `${model.brand} ${model.name} · ${optionSummary({ ...option, ramGB: ramValue, storage: storageValue })} · ${CONDITIONS[condition].label} · ${quantity}대` : "모델을 선택하면 조회할 수 있어요"}
            </p>
            <button
              onClick={submit}
              disabled={!model || model.dummy}
              className="bg-brand-gradient flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-base font-extrabold text-white shadow-lg shadow-brand/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              시세 조회 <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Panel({ step, title, hint, children }: { step: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex min-h-0 flex-col rounded-3xl bg-white p-6 text-ink shadow-float">
      <header className="mb-5 flex items-center gap-2.5">
        <span className="bg-brand-gradient grid h-7 w-7 place-items-center rounded-full text-sm font-extrabold text-white">{step}</span>
        <h2 className="text-lg font-extrabold">{title}</h2>
        {hint && <span className="ml-auto text-xs text-mute">{hint}</span>}
      </header>
      {children}
    </section>
  );
}

function Placeholder({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="grid flex-1 place-items-center rounded-2xl border-2 border-dashed border-line text-center">
      <div className="text-mute">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-field">{icon}</span>
        <p className="mt-4 text-sm font-semibold">{text}</p>
      </div>
    </div>
  );
}

function SpecRow({ label, value, changed }: { label: string; value: React.ReactNode; changed?: string }) {
  return (
    <div className="grid grid-cols-[88px_1fr] gap-3 px-4 py-3">
      <dt className="text-mute">{label}</dt>
      <dd className="font-semibold">
        {changed ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-mute line-through">{value}</span>→<span className="rounded-md bg-[#fff4e0] px-1.5 py-0.5 text-[#c77700]">{changed}</span>
          </span>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

function SmallChip({ active, base, children, onClick }: { active: boolean; base: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold transition",
        active ? "border-brand bg-brand text-white" : "border-line bg-white text-[#57524f] hover:border-brand/50",
      )}
    >
      {children}
      {base && <span className={cn("absolute -right-1 -top-1.5 rounded px-1 text-[9px]", active ? "bg-ink text-white" : "bg-line text-mute")}>기본</span>}
    </button>
  );
}

function EditableRow({
  label,
  value,
  changed,
  open,
  onToggle,
  onReset,
  children,
}: {
  label: string;
  value: string;
  changed?: string;
  open: boolean;
  onToggle: () => void;
  onReset: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("px-4 py-3 transition", open && "bg-[#fffaf6]")}>
      <div className="grid grid-cols-[88px_1fr_auto] items-center gap-3">
        <dt className="text-mute">{label}</dt>
        <dd className="font-semibold">
          {changed ? (
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-mute line-through">{value}</span>→<span className="rounded-md bg-[#fff4e0] px-1.5 py-0.5 text-[#c77700]">{changed}</span>
            </span>
          ) : (
            value
          )}
        </dd>
        <button
          onClick={onToggle}
          className={cn(
            "flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition",
            open ? "bg-brand text-white" : "bg-[#fff1e8] text-brand hover:bg-brand hover:text-white",
          )}
        >
          {open ? "완료" : <><Pencil className="h-3 w-3" /> 변경</>}
        </button>
      </div>
      {open && (
        <div className="mt-3 space-y-2.5 rounded-xl border border-brand/25 bg-white p-3">
          {children}
          {changed && (
            <button onClick={onReset} className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-mute hover:text-ink">
              <RotateCcw className="h-3 w-3" /> 기본값으로
            </button>
          )}
        </div>
      )}
    </div>
  );
}
