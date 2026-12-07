import { MODELS, type AssetModel, type SpecOption } from "@/data/models";

/** 사진 한 장에서 읽어낸 원문 + 항목 */
export type PhotoKind = "label" | "sysinfo";

export interface ExtractedField {
  key: "brand" | "name" | "modelCode" | "madeAt" | "power" | "cpu" | "ramGB" | "os" | "arch";
  label: string;
  value: string;
  source: PhotoKind;
}

export interface OcrResult {
  photos: { kind: PhotoKind; title: string; image: string; lines: string[] }[];
  fields: ExtractedField[];
  match: null | {
    modelId: string;
    optionId: string;
    label: string;
    modelCode: string;
    /** 기본 사양과 다르게 읽힌 값 → 사양표에 자동 반영 */
    ramGB?: number;
    os?: "genuine";
  };
  /** 확인이 필요한 점 */
  warnings: string[];
  confidence: number;
}

export const PHOTO_KIND_LABEL: Record<PhotoKind, string> = { label: "제품 라벨", sysinfo: "시스템 정보" };

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** 라벨의 전체 모델코드(NT750XFT-A51A)로 DB 모델·옵션을 찾습니다. */
export function findByModelCode(code: string): { model: AssetModel; option: SpecOption } | null {
  const c = norm(code);
  const model = MODELS.filter((m) => c.startsWith(norm(m.modelCode))).sort((a, b) => b.modelCode.length - a.modelCode.length)[0];
  if (!model) return null;
  const rest = c.slice(norm(model.modelCode).length);
  const option = model.options.find((o) => rest.startsWith(norm(o.id))) ?? model.options[0];
  return { model, option };
}

/** 읽어낸 항목을 DB 기본 사양과 비교해 자동 반영값·경고를 만듭니다. */
export function buildResult(photos: OcrResult["photos"], fields: ExtractedField[]): OcrResult {
  const get = (k: ExtractedField["key"]) => fields.find((f) => f.key === k)?.value;
  const code = get("modelCode");
  const found = code ? findByModelCode(code) : null;
  const warnings: string[] = [];

  if (!found) {
    warnings.push(`모델코드 ${code ?? "(없음)"}가 DB에 없어요. 목록에서 직접 골라주세요.`);
    return { photos, fields, match: null, warnings, confidence: 0.62 };
  }

  const { model, option } = found;
  const match: NonNullable<OcrResult["match"]> = {
    modelId: model.id,
    optionId: option.id,
    label: `${model.brand} ${model.name}`,
    modelCode: `${model.modelCode}-${option.id.toUpperCase()}`,
  };

  const ram = get("ramGB");
  if (ram && option.ramGB && Number(ram) !== option.ramGB) {
    match.ramGB = Number(ram);
    warnings.push(`RAM이 기본 ${option.ramGB}GB와 달라요 → ${ram}GB로 반영했어요 (증설로 판단).`);
  }
  const cpu = get("cpu");
  if (cpu && option.cpu && !norm(cpu).includes(norm(option.cpu.model))) {
    warnings.push(`CPU(${cpu})가 이 모델 기본 사양(${option.cpu.model})과 달라요. 같은 기기 사진인지 확인해 주세요.`);
  }
  const os = get("os");
  if (os && option.os && !norm(os).includes(norm(option.os.split(" ")[0]))) {
    warnings.push(`설치된 OS(${os})가 출고 OS(${option.os})와 달라요. 라이선스 인증 여부를 확인해 주세요.`);
  }
  const made = get("madeAt");
  if (made && !made.includes(String(model.year))) warnings.push(`제조년월(${made})이 DB 출시연도(${model.year})와 달라요.`);

  return { photos, fields, match, warnings, confidence: 0.94 };
}

/* ---------- 시연용 판독 결과 (실제 OCR 대신) ---------- */

export const DEMO_PHOTOS: OcrResult["photos"] = [
  {
    kind: "label",
    title: "제품 라벨",
    image: "/samples/nt750xft-label.svg",
    lines: ["SAMSUNG  Galaxy Book3", "기기의 명칭(모델명): 노트북컴퓨터(NT750XFT)", "MODEL CODE: NT750XFT-A51A", "정격입력: 20V ⎓ 2.25A (45W)", "제조년월: 2023.05"],
  },
  {
    kind: "sysinfo",
    title: "시스템 정보 캡처",
    image: "/samples/nt750xft-sysinfo.svg",
    lines: ["프로세서: 13th Gen Intel(R) Core(TM) i5-1335U 1.30 GHz", "설치된 RAM: 16.0GB(15.7GB 사용 가능)", "시스템 종류: 64비트 운영 체제, x64 기반 프로세서", "에디션: Windows 11 Home · 정품 인증됨"],
  },
];

export const DEMO_FIELDS: ExtractedField[] = [
  { key: "brand", label: "제조사", value: "삼성", source: "label" },
  { key: "name", label: "모델명", value: "Galaxy Book3", source: "label" },
  { key: "modelCode", label: "모델코드", value: "NT750XFT-A51A", source: "label" },
  { key: "madeAt", label: "제조년월", value: "2023년 5월", source: "label" },
  { key: "power", label: "정격입력", value: "20V 2.25A (45W)", source: "label" },
  { key: "cpu", label: "CPU", value: "Intel Core i5-1335U 1.30GHz", source: "sysinfo" },
  { key: "ramGB", label: "RAM", value: "16", source: "sysinfo" },
  { key: "os", label: "OS", value: "Windows 11 Home", source: "sysinfo" },
  { key: "arch", label: "시스템 종류", value: "64비트 (x64)", source: "sysinfo" },
];
