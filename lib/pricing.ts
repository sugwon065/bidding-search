import {
  CATEGORY_TRAITS,
  MODELS,
  MONTHS,
  modelLabel,
  optionSummary,
  storageLabel,
  type AssetModel,
  type SpecOption,
  type StorageType,
} from "@/data/models";

/** 상태 등급: 1(가장 좋음) ~ 5(부품용) */
export type Condition = "1" | "2" | "3" | "4" | "5";
export const CONDITION_KEYS: Condition[] = ["1", "2", "3", "4", "5"];
export type SourceKey = "company" | "web";
export const SOURCE_KEYS: SourceKey[] = ["company", "web"];
/** genuine: 정품 인증 / unactivated: 라이선스 있으나 미인증 / none: 없음 */
export type OsLicense = "genuine" | "unactivated" | "none";

export interface PriceQuery {
  modelId: string;
  optionId: string;
  condition: Condition;
  accessories: { main: boolean; box: boolean; manual: boolean };
  os: OsLicense;
  /** 기본 사양과 다를 때만 값이 있음 */
  ramGB?: number;
  storage?: { gb: number; type: StorageType };
  quantity: number;
}

export interface SourcePrice {
  key: SourceKey;
  /** 기준값: 회사 = 최근 월, 웹 = 중앙값 */
  value: number;
  /** 수집된 가격들의 최저 · 중앙 · 최고 */
  low: number;
  median: number;
  high: number;
  note: string;
}

export interface Adjustment {
  label: string;
  /** 곱하는 보정 (상태·구성품 등) */
  factor?: number;
  /** 더하는 보정 (사양 변경, 원) */
  amount?: number;
}

export interface SpecRow {
  label: string;
  base: string;
  actual: string;
  changed: boolean;
}

export interface Peer {
  modelId: string;
  label: string;
  spec: string;
  year: number;
  price: number;
  source: SourceKey;
  current: boolean;
}

export interface PriceResult {
  query: PriceQuery;
  model: AssetModel;
  option: SpecOption;
  sources: Partial<Record<SourceKey, SourcePrice>>;
  primary: SourceKey;
  base: number;
  adjustments: Adjustment[];
  unit: number;
  low: number;
  high: number;
  total: number;
  change?: number;
  trend: { month: string; price: number }[];
  specRows: SpecRow[];
  /** 보고서에 남길 조건 요약 */
  notes: string[];
  peers: Peer[];
  /** 같은 옵션의 최근 사내 거래 이력 (최신순, 월별 대표 6건) */
  history: Trade[];
  /** 같은 옵션의 최근 6개월 사내 거래 전체 (최신순, 자세히 보기용) */
  historyAll: Trade[];
}

export interface Trade {
  date: string;
  title: string;
  condition: Condition;
  quantity: number;
  unit: number;
}

export const CONDITIONS: Record<Condition, { label: string; desc: string; factor: number }> = {
  "1": { label: "1등급", desc: "신품급 · 사용 흔적 거의 없음", factor: 1 },
  "2": { label: "2등급", desc: "미세 기스 · 정상 작동", factor: 0.92 },
  "3": { label: "3등급", desc: "생활 기스 · 정상 작동", factor: 0.85 },
  "4": { label: "4등급", desc: "찍힘·변색 등 외관 손상 · 작동은 정상", factor: 0.72 },
  "5": { label: "5등급", desc: "고장·부품 결함 · 부품용", factor: 0.5 },
};

/** 예전 A/B/C 기록도 읽을 수 있게 */
export const conditionLabel = (c: string) => CONDITIONS[c as Condition]?.label ?? `${c}급`;

export const OS_LICENSE: Record<OsLicense, { label: string; factor: number }> = {
  genuine: { label: "정품 인증", factor: 1 },
  unactivated: { label: "라이선스 있음 · 미인증", factor: 0.96 },
  none: { label: "없음", factor: 0.92 },
};

export const SOURCE_META: Record<SourceKey, { label: string; color: string; range: number }> = {
  company: { label: "회사 시세", color: "#f26f30", range: 0.08 },
  web: { label: "웹 시세", color: "#5b6b7f", range: 0.12 },
};

/** 예전에 저장된 보고서(AI 예측 등)도 깨지지 않게 출처 정보를 꺼냅니다. */
export function sourceMeta(k: string) {
  return SOURCE_META[k as SourceKey] ?? { label: k === "ai" ? "AI 예측(이전)" : k, color: "#8c8784", range: 0.2 };
}

/** 사양 변경 단가 (원) */
const RAM_PER_GB = { default: 1800, 서버: 900 } as const;
const STORAGE_PER_GB: Record<StorageType, number> = { SSD: 40, HDD: 12 };

const round = (n: number) => Math.round(n / 1000) * 1000;

function median(xs: number[]) {
  const a = [...xs].sort((x, y) => x - y);
  const mid = a.length >> 1;
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

/** 가격 묶음 → 최저·중앙·최고 */
function spread(prices: number[]) {
  return { low: round(Math.min(...prices)), median: round(median(prices)), high: round(Math.max(...prices)) };
}


function sourcesOf(m: AssetModel, o: SpecOption) {
  const sources: PriceResult["sources"] = {};
  const cp = o.companyPrices;
  if (cp?.length) sources.company = { key: "company", value: cp[cp.length - 1], ...spread(cp), note: `최근 6개월 사내 거래 ${ALL_TRADES}건` };
  const wl = o.webListings;
  if (wl?.length) {
    // 중고 매물 판매가 그대로 최저·중앙·최고
    const sp = spread(wl.map((l) => l.price));
    const sites = [...new Set(wl.map((l) => l.site))].join("·");
    sources.web = { key: "web", value: sp.median, ...sp, note: `${sites} 중고 매물 ${wl.length}건 · 판매가 기준` };
  }
  // 시세 출처 순서: 회사 → 웹 (모든 모델은 둘 중 하나 이상을 가짐)
  const primary: SourceKey = sources.company ? "company" : "web";
  return { sources, primary, base: sources[primary]!.value };
}

function quantityFactor(q: number): Adjustment | null {
  if (q >= 100) return { label: "대량 100대 이상", factor: 0.88 };
  if (q >= 50) return { label: "대량 50대 이상", factor: 0.92 };
  if (q >= 10) return { label: "10대 이상", factor: 0.96 };
  return null;
}

export function calculatePrice(model: AssetModel, option: SpecOption, query: PriceQuery): PriceResult {
  const traits = CATEGORY_TRAITS[model.category];
  const { sources, primary, base } = sourcesOf(model, option);
  const adjustments: Adjustment[] = [];
  const notes: string[] = [];

  // 1) 사양 변경 (더하기)
  const ram = query.ramGB ?? option.ramGB;
  if (traits.hasSpec && option.ramGB && ram && ram !== option.ramGB) {
    const per = model.category === "서버" ? RAM_PER_GB.서버 : RAM_PER_GB.default;
    adjustments.push({ label: `RAM ${option.ramGB}→${ram}GB`, amount: (ram - option.ramGB) * per });
    notes.push(`RAM ${ram}GB`);
  }
  const sto = query.storage ?? option.storage;
  if (traits.hasSpec && option.storage && sto && (sto.gb !== option.storage.gb || sto.type !== option.storage.type)) {
    const diff = sto.gb * STORAGE_PER_GB[sto.type] - option.storage.gb * STORAGE_PER_GB[option.storage.type];
    adjustments.push({ label: `저장장치 → ${storageLabel(sto)}`, amount: diff });
    notes.push(`저장장치 ${storageLabel(sto)}`);
  }

  // 2) 상태·구성품·OS·수량 (곱하기)
  const cond = CONDITIONS[query.condition];
  if (cond.factor !== 1) adjustments.push({ label: `상태 ${cond.label}`, factor: cond.factor });
  notes.push(cond.label);

  if (!query.accessories.main) {
    adjustments.push({ label: `${traits.accessory} 없음`, factor: model.category === "노트북" ? 0.94 : model.category === "서버" ? 0.95 : 0.98 });
    notes.push(`${traits.accessory} 없음`);
  }
  if (!query.accessories.box) {
    adjustments.push({ label: "박스 없음", factor: 0.98 });
    notes.push("박스 없음");
  }
  if (!query.accessories.manual) adjustments.push({ label: "설명서 없음", factor: 0.99 });

  if (traits.hasOs && query.os !== "genuine") {
    const os = OS_LICENSE[query.os];
    adjustments.push({ label: `OS ${os.label}`, factor: os.factor });
    notes.push(`OS ${os.label}`);
  }

  const qf = quantityFactor(query.quantity);
  if (qf) adjustments.push(qf);

  const added = adjustments.reduce((s, a) => s + (a.amount ?? 0), base);
  const unit = Math.max(0, round(adjustments.reduce((v, a) => v * (a.factor ?? 1), added)));
  const range = SOURCE_META[primary].range;

  const cp = option.companyPrices;
  const series = cp ?? syntheticTrend(base, model.id + option.id);
  const change = cp && cp.length > 1 ? ((cp[cp.length - 1] - cp[cp.length - 2]) / cp[cp.length - 2]) * 100 : undefined;

  return {
    query,
    model,
    option,
    sources,
    primary,
    base,
    adjustments,
    unit,
    low: round(unit * (1 - range)),
    high: round(unit * (1 + range)),
    total: unit * query.quantity,
    change,
    trend: series.map((price, i) => ({ month: MONTHS[i], price })),
    specRows: specRows(model, option, query),
    notes,
    peers: peersOf(model, option),
    history: tradeHistory(model, option),
    historyAll: tradeHistoryAll(model, option),
  };
}

/** 더미 거래 이력: 회사 시세(월별 단가)를 바탕으로 만든 거래 기록 */
const TRADE_TITLES = ["A대학교 불용품 매각", "B구청 전산장비 매각", "C공사 노후 PC 교체", "D병원 불용 물품", "E금융 IT자산 처분", "리스 반납 물량", "F연구원 매각 공고", "G교육청 불용 PC"];

function tradeHistory(m: AssetModel, o: SpecOption): Trade[] {
  const cp = o.companyPrices;
  if (!cp?.length) return [];
  let h = 7;
  for (const c of m.id + o.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = (n: number) => {
    h = (h * 1103515245 + 12345) >>> 0;
    return (h >>> 8) % n;
  };
  return cp
    .map((price, i) => {
      const cond = (["1", "2", "2", "3", "3", "4"] as Condition[])[rnd(6)];
      const qty = [3, 8, 12, 20, 35, 60, 110][rnd(7)];
      const month = 7 + i;
      // 이번 달(12월) 거래는 오늘(7일) 이전 날짜만
      const day = month === 12 ? 1 + rnd(6) : 3 + rnd(25);
      return {
        date: `2026.${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}`,
        title: TRADE_TITLES[rnd(TRADE_TITLES.length)],
        condition: cond,
        quantity: qty,
        unit: round(price * CONDITIONS[cond].factor * (qty >= 50 ? 0.92 : qty >= 10 ? 0.96 : 1)),
      };
    })
    .reverse();
}

/** 자세히 보기용: 월별 대표 거래 6건 + 같은 기간의 다른 거래를 더해 모두 ALL_TRADES건 */
const ALL_TRADES = 20;

function tradeHistoryAll(m: AssetModel, o: SpecOption): Trade[] {
  const base = tradeHistory(m, o);
  const cp = o.companyPrices;
  if (!cp?.length) return base;
  let h = 11;
  for (const c of o.id + m.id + "all") h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = (n: number) => {
    h = (h * 1103515245 + 12345) >>> 0;
    return (h >>> 8) % n;
  };
  const used = new Set(base.map((t) => t.date));
  const extra: Trade[] = [];
  while (base.length + extra.length < ALL_TRADES) {
    const i = rnd(cp.length);
    const month = 7 + i;
    const day = month === 12 ? 1 + rnd(6) : 1 + rnd(28);
    const date = `2026.${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}`;
    if (used.has(date)) continue;
    used.add(date);
    const cond = (["1", "1", "2", "2", "3", "3", "4"] as Condition[])[rnd(7)];
    const qty = [2, 5, 8, 12, 15, 20, 30, 45, 60][rnd(9)];
    const jitter = 0.97 + rnd(7) / 100; // ±3% 안쪽 흔들림
    extra.push({
      date,
      title: TRADE_TITLES[rnd(TRADE_TITLES.length)],
      condition: cond,
      quantity: qty,
      unit: round(cp[i] * jitter * CONDITIONS[cond].factor * (qty >= 50 ? 0.92 : qty >= 10 ? 0.96 : 1)),
    });
  }
  return [...base, ...extra].sort((a, b) => b.date.localeCompare(a.date));
}

function specRows(m: AssetModel, o: SpecOption, q: PriceQuery): SpecRow[] {
  const row = (label: string, base: string, actual = base): SpecRow => ({ label, base, actual, changed: base !== actual });
  const rows: SpecRow[] = [row("모델코드", m.modelCode), row("출시연도", `${m.year}년`)];
  if (o.cpu) {
    const c = o.cpu;
    const detail = [c.family, c.gen ? `${c.gen}세대` : null, c.suffix ? `${c.suffix}` : null].filter(Boolean).join(" · ");
    rows.push(row("CPU", `${c.model}${c.count && c.count > 1 ? ` ×${c.count}` : ""} (${detail})`));
  }
  if (o.ramGB) rows.push(row("RAM", `${o.ramGB}GB`, `${q.ramGB ?? o.ramGB}GB`));
  if (o.storage) rows.push(row("저장장치", storageLabel(o.storage), storageLabel(q.storage ?? o.storage)));
  if (o.gpu) rows.push(row("GPU", o.gpu));
  if (m.display) rows.push(row("화면", m.display));
  if (o.os && CATEGORY_TRAITS[m.category].hasOs) rows.push(row("OS 라이선스", o.os, q.os === "genuine" ? o.os : `${o.os} (${OS_LICENSE[q.os].label})`));
  return rows;
}

/** 같은 품목의 다른 모델(대표 옵션) 기준가 비교 */
function peersOf(m: AssetModel, o: SpecOption): Peer[] {
  return MODELS.filter((x) => x.category === m.category && !x.dummy)
    .map((x) => {
      const xo = x.id === m.id ? o : x.options[0];
      const { base, primary } = sourcesOf(x, xo);
      return { modelId: x.id, label: modelLabel(x), spec: optionSummary(xo), year: x.year, price: base, source: primary, current: x.id === m.id };
    })
    .sort((a, b) => Math.abs(a.year - m.year) - Math.abs(b.year - m.year) || b.price - a.price)
    .slice(0, 6)
    .sort((a, b) => b.price - a.price);
}

function syntheticTrend(base: number, seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return MONTHS.map((_, i) => {
    const wobble = (((h >> i) & 7) - 3) / 100;
    return round(base * (1 + (5 - i) * 0.015 + wobble));
  });
}
