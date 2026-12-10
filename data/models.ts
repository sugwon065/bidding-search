export const CATEGORIES = ["노트북", "데스크톱", "서버", "모니터"] as const;
export type Category = (typeof CATEGORIES)[number];

export type StorageType = "SSD" | "HDD";

/** CPU는 세대·등급·접미사를 따로 저장해 보정·필터에 쓰기 쉽게 합니다. */
export interface Cpu {
  brand: "Intel" | "AMD" | "Apple";
  /** 등급: i3 / i5 / i7, Ryzen 5, M2, Xeon Silver ... */
  family: string;
  /** 세대 (Intel 10세대 → 10). Apple·Xeon 등은 생략 */
  gen?: number;
  /** 접미사: U(저전력) / P / H(고성능) / G7 ... */
  suffix?: string;
  /** 전체 모델명 */
  model: string;
  /** 소켓 수 (서버) */
  count?: number;
}

/** 같은 모델 안의 사양 옵션 (가격은 옵션 단위로 관리) */
export interface SpecOption {
  id: string;
  cpu?: Cpu;
  ramGB?: number;
  storage?: { gb: number; type: StorageType };
  gpu?: string;
  os?: string;
  /** 신품 가격 (원): 다나와 최저가 기준 (참고용) */
  launchPrice?: number;
  /** 회사 시세: 최근 6개월 매입 단가 (원), 오래된 순 */
  companyPrices?: number[];
  /** 웹 시세: 중고 매물 판매가 (원). 최저·중앙·최고를 그대로 씀 */
  webListings?: WebListing[];
}

/** 웹에서 찾은 중고 매물 한 건 */
export interface WebListing {
  site: "번개장터" | "중고나라" | "당근";
  title: string;
  price: number;
}

export interface AssetModel {
  id: string;
  category: Category;
  brand: string;
  name: string;
  /** 사진 인식에서 찾을 때 핵심 키 */
  modelCode: string;
  year: number;
  display?: string;
  options: SpecOption[];
  /** 시연용 더미: 목록·선택은 되지만 시세 데이터가 없어 조회할 수 없음 */
  dummy?: boolean;
}

export const MONTHS = ["7월", "8월", "9월", "10월", "11월", "12월"];

const intel = (family: string, model: string, gen?: number, suffix?: string): Cpu => ({ brand: "Intel", family, model, gen, suffix });
const xeon = (family: string, model: string, count = 2): Cpu => ({ brand: "Intel", family, model, count });
const ssd = (gb: number) => ({ gb, type: "SSD" as const });
const hdd = (gb: number) => ({ gb, type: "HDD" as const });

/**
 * 시연 대상: 삼성 갤럭시북3 NT750XFT 한 모델만.
 * - 사양: 다나와 상품 정보 (i5-1335U·i7-1355U / 16GB LPDDR4x 온보드 / NVMe SSD / 15.6" FHD 눈부심 방지 / 1.57kg)
 * - 신품가: 다나와 최저가 (2026.12.10 조회) A51A 256GB Win11 1,303,000원 · A71A 512GB(OS 없음) 1,390,000원
 * - 웹 시세: 번개장터 NT750XFT 검색 매물 (2026.12.10 조회, 판매 희망가).
 *   실제 매물은 38만~65만원으로 들쭉날쭉해서, 같은 사양끼리 비슷한 범위로 다듬음 (중앙값은 실제와 같게 유지)
 *   실제가: A51A 381,500 / 381,500 / 523,200 / 534,100 / 650,000 · A71A 750,000 / 890,000 / 900,000
 * - 회사 시세: 시연용 가상 사내 거래 단가. 12월 값을 현재 중고 매물 중앙값(A51A 523,200원 · A71A 895,000원)에 맞추고, 이전 달은 월 1.5% 안팎 감가를 거꾸로 적용
 */
export const MODELS: AssetModel[] = [
  {
    id: "nt750xft", category: "노트북", brand: "삼성", name: "갤럭시북3", modelCode: "NT750XFT", year: 2023, display: '15.6" FHD',
    options: [
      {
        id: "a51a", cpu: intel("i5", "i5-1335U", 13, "U"), ramGB: 16, storage: ssd(256), gpu: "내장", os: "Windows 11 Home",
        launchPrice: 1303000,
        companyPrices: [565000, 556000, 548000, 539000, 530000, 520000],
        webListings: [
          { site: "번개장터", title: "갤럭시북3 NT750XFT i5 16GB 256GB 15인치 노트북", price: 489000 },
          { site: "번개장터", title: "갤럭시북3 NT750XFT 실버 i5 16GB 256GB 15인치 노트북", price: 498000 },
          { site: "번개장터", title: "갤럭시북3 NT750XFT-A51AS i5 16GB 256GB 15인치", price: 523200 },
          { site: "번개장터", title: "삼성 갤럭시북3 NT750XFT-A51AG i5 16GB 256GB 15인치", price: 534100 },
          { site: "번개장터", title: "(가성비 노트북 중고) 삼성전자 갤럭시북3 NT750XFT-A51A", price: 552000 },
        ],
      },
      {
        id: "a71a", cpu: intel("i7", "i7-1355U", 13, "U"), ramGB: 16, storage: ssd(512), gpu: "내장", os: "Windows 11 Home",
        launchPrice: 1390000,
        companyPrices: [960000, 948000, 935000, 922000, 908000, 895000],
        webListings: [
          { site: "번개장터", title: "갤럭시북3 NT750XFT-A71A", price: 868000 },
          { site: "번개장터", title: "삼성 노트북 갤럭시북3 NT750XFT-A71A", price: 890000 },
          { site: "번개장터", title: "삼성 갤럭시 노트북 3 NT750XFT-A71A 인텔 최신 i7 FHD", price: 900000 },
        ],
      },
    ],
  },

  /* ---------------- 시연용 더미 (목록·선택만, 시세 조회 불가) ---------------- */
  // 노트북
  { dummy: true, id: "nt550xcj", category: "노트북", brand: "삼성", name: "노트북 Plus", modelCode: "NT550XCJ", year: 2020, display: '15.6" FHD',
    options: [
      { id: "k58", cpu: intel("i5", "i5-10210U", 10, "U"), ramGB: 8, storage: ssd(256), gpu: "내장", os: "Win10 Home" },
      { id: "k38", cpu: intel("i3", "i3-10110U", 10, "U"), ramGB: 4, storage: ssd(128), gpu: "내장", os: "Win10 Home" },
    ] },
  { dummy: true, id: "16z90r", category: "노트북", brand: "LG", name: "그램16", modelCode: "16Z90R", year: 2023, display: '16" WQXGA',
    options: [
      { id: "ga7ck", cpu: intel("i7", "i7-1360P", 13, "P"), ramGB: 16, storage: ssd(512), gpu: "내장", os: "Win11 Home" },
      { id: "ga5ck", cpu: intel("i5", "i5-1340P", 13, "P"), ramGB: 16, storage: ssd(256), gpu: "내장", os: "Win11 Home" },
    ] },
  { dummy: true, id: "15z90n", category: "노트북", brand: "LG", name: "그램15", modelCode: "15Z90N", year: 2020, display: '15.6" FHD',
    options: [{ id: "vr5dk", cpu: intel("i5", "i5-1035G7", 10, "G7"), ramGB: 8, storage: ssd(256), gpu: "내장", os: "Win10 Home" }] },
  { dummy: true, id: "t14g3", category: "노트북", brand: "레노버", name: "ThinkPad T14 Gen3", modelCode: "21AH", year: 2022, display: '14" WUXGA',
    options: [{ id: "i5", cpu: intel("i5", "i5-1245U", 12, "U"), ramGB: 16, storage: ssd(512), gpu: "내장", os: "Win11 Pro" }] },
  { dummy: true, id: "mba-m2", category: "노트북", brand: "Apple", name: "MacBook Air M2", modelCode: "A2681", year: 2022, display: '13.6" Liquid Retina',
    options: [
      { id: "8-256", cpu: { brand: "Apple", family: "M2", model: "Apple M2 8코어" }, ramGB: 8, storage: ssd(256), gpu: "M2 8코어", os: "macOS" },
      { id: "16-512", cpu: { brand: "Apple", family: "M2", model: "Apple M2 8코어" }, ramGB: 16, storage: ssd(512), gpu: "M2 10코어", os: "macOS" },
    ] },
  { dummy: true, id: "latitude5420", category: "노트북", brand: "Dell", name: "Latitude 5420", modelCode: "P137G", year: 2021, display: '14" FHD',
    options: [{ id: "i5", cpu: intel("i5", "i5-1145G7", 11, "G7"), ramGB: 16, storage: ssd(256), gpu: "내장", os: "Win10 Pro" }] },
  { dummy: true, id: "gf63", category: "노트북", brand: "MSI", name: "GF63 Thin", modelCode: "11UC", year: 2021, display: '15.6" FHD 144Hz',
    options: [{ id: "3050", cpu: intel("i5", "i5-11400H", 11, "H"), ramGB: 8, storage: ssd(512), gpu: "RTX 3050", os: "없음 (FreeDOS)" }] },
  // 데스크톱
  { dummy: true, id: "db400t8a", category: "데스크톱", brand: "삼성", name: "DB400T8A", modelCode: "DB400T8A", year: 2018,
    options: [{ id: "i5", cpu: intel("i5", "i5-8500", 8), ramGB: 8, storage: ssd(256), gpu: "내장", os: "Win10 Pro" }] },
  { dummy: true, id: "b70tv", category: "데스크톱", brand: "LG", name: "B70TV", modelCode: "B70TV-AX50K", year: 2019,
    options: [{ id: "i5", cpu: intel("i5", "i5-9500", 9), ramGB: 8, storage: ssd(256), gpu: "내장", os: "Win10 Pro" }] },
  { dummy: true, id: "prodesk400g7", category: "데스크톱", brand: "HP", name: "ProDesk 400 G7 SFF", modelCode: "1C7A1PA", year: 2020,
    options: [{ id: "i5", cpu: intel("i5", "i5-10500", 10), ramGB: 16, storage: ssd(512), gpu: "내장", os: "Win10 Pro" }] },
  { dummy: true, id: "optiplex7090", category: "데스크톱", brand: "Dell", name: "OptiPlex 7090 MT", modelCode: "D29M", year: 2021,
    options: [
      { id: "i7", cpu: intel("i7", "i7-10700", 10), ramGB: 16, storage: ssd(512), gpu: "내장", os: "Win10 Pro" },
      { id: "i5", cpu: intel("i5", "i5-10500", 10), ramGB: 8, storage: ssd(256), gpu: "내장", os: "Win10 Pro" },
    ] },
  // 서버
  { dummy: true, id: "r740", category: "서버", brand: "Dell", name: "PowerEdge R740", modelCode: "E31S", year: 2019,
    options: [{ id: "4210", cpu: xeon("Xeon Silver", "Xeon Silver 4210"), ramGB: 128, storage: hdd(2400), os: "없음" }] },
  { dummy: true, id: "dl380g10", category: "서버", brand: "HPE", name: "ProLiant DL380 Gen10", modelCode: "868703-B21", year: 2019,
    options: [{ id: "5218", cpu: xeon("Xeon Gold", "Xeon Gold 5218"), ramGB: 128, storage: hdd(1200), os: "없음" }] },
  { dummy: true, id: "r640", category: "서버", brand: "Dell", name: "PowerEdge R640", modelCode: "E39S", year: 2018,
    options: [{ id: "4114", cpu: xeon("Xeon Silver", "Xeon Silver 4114"), ramGB: 64, storage: hdd(600), os: "없음" }] },
  { dummy: true, id: "sr650", category: "서버", brand: "레노버", name: "ThinkSystem SR650", modelCode: "7X06", year: 2019,
    options: [{ id: "4214", cpu: xeon("Xeon Silver", "Xeon Silver 4214"), ramGB: 64, storage: hdd(1200), os: "없음" }] },
  // 모니터
  { dummy: true, id: "27mp500", category: "모니터", brand: "LG", name: "27MP500", modelCode: "27MP500-B", year: 2021, display: '27" FHD IPS', options: [{ id: "std" }] },
  { dummy: true, id: "s24r350", category: "모니터", brand: "삼성", name: "S24R350", modelCode: "LS24R350FZKXKR", year: 2019, display: '24" FHD IPS', options: [{ id: "std" }] },
  { dummy: true, id: "p2422h", category: "모니터", brand: "Dell", name: "P2422H", modelCode: "P2422H", year: 2021, display: '24" FHD IPS · 피벗', options: [{ id: "std" }] },
  { dummy: true, id: "s27a600", category: "모니터", brand: "삼성", name: "S27A600U", modelCode: "LS27A600UUKXKR", year: 2021, display: '27" QHD · USB-C', options: [{ id: "std" }] },
];

export const findModel = (id: string) => MODELS.find((m) => m.id === id);
export const modelLabel = (m: Pick<AssetModel, "brand" | "name">) => `${m.brand} ${m.name}`;

export const storageLabel = (s?: { gb: number; type: StorageType }) =>
  s ? `${s.gb >= 1000 ? `${(s.gb / 1000).toFixed(1).replace(".0", "")}TB` : `${s.gb}GB`} ${s.type}` : "-";

/** 옵션 한 줄 요약: "i5-1335U · 16GB · 512GB SSD" */
export function optionSummary(o: Pick<SpecOption, "cpu" | "ramGB" | "storage" | "gpu">) {
  const parts = [o.cpu ? `${o.cpu.model}${o.cpu.count && o.cpu.count > 1 ? ` ×${o.cpu.count}` : ""}` : null, o.ramGB ? `${o.ramGB}GB` : null, o.storage ? storageLabel(o.storage) : null];
  if (o.gpu && o.gpu !== "내장") parts.push(o.gpu);
  return parts.filter(Boolean).join(" · ") || "기본 구성";
}

/** 품목별로 의미 있는 입력 항목 */
export const CATEGORY_TRAITS: Record<Category, { hasSpec: boolean; hasOs: boolean; accessory: string }> = {
  노트북: { hasSpec: true, hasOs: true, accessory: "정품 어댑터" },
  데스크톱: { hasSpec: true, hasOs: true, accessory: "전원 케이블" },
  서버: { hasSpec: true, hasOs: false, accessory: "레일킷" },
  모니터: { hasSpec: false, hasOs: false, accessory: "전원·신호 케이블" },
};
