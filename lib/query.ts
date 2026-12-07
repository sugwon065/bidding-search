import type { StorageType } from "@/data/models";
import { CONDITION_KEYS, type Condition, type OsLicense, type PriceQuery } from "@/lib/pricing";

/** 검색 조건 ↔ URL 쿼리 (검색 페이지 → 대시보드, 대시보드 → 조건 수정) */
export function queryToParams(q: PriceQuery) {
  const p = new URLSearchParams({
    m: q.modelId,
    o: q.optionId,
    c: q.condition,
    acc: [q.accessories.main, q.accessories.box, q.accessories.manual].map(Number).join(""),
    os: q.os,
    q: String(q.quantity),
  });
  if (q.ramGB) p.set("ram", String(q.ramGB));
  if (q.storage) p.set("sto", `${q.storage.gb}${q.storage.type}`);
  return p.toString();
}

export function paramsToQuery(p: URLSearchParams): PriceQuery | null {
  const modelId = p.get("m");
  const optionId = p.get("o");
  if (!modelId || !optionId) return null;
  const acc = (p.get("acc") ?? "111").padEnd(3, "1");
  const sto = p.get("sto")?.match(/^(\d+)(SSD|HDD)$/);
  return {
    modelId,
    optionId,
    condition: (CONDITION_KEYS.includes(p.get("c") as Condition) ? p.get("c") : "1") as Condition,
    accessories: { main: acc[0] === "1", box: acc[1] === "1", manual: acc[2] === "1" },
    os: (["genuine", "unactivated", "none"].includes(p.get("os") ?? "") ? p.get("os") : "genuine") as OsLicense,
    ramGB: p.get("ram") ? Number(p.get("ram")) : undefined,
    storage: sto ? { gb: Number(sto[1]), type: sto[2] as StorageType } : undefined,
    quantity: Math.max(1, Number(p.get("q")) || 1),
  };
}
