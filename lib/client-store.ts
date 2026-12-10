"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Condition, SourceKey } from "@/lib/pricing";

/* ---------- 저장소 구독 (localStorage/sessionStorage → React) ---------- */
const STORE_EVENT = "ap-store";
const notify = () => window.dispatchEvent(new Event(STORE_EVENT));
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(STORE_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(STORE_EVENT, cb);
  };
}
/** 서버 렌더링 중에는 undefined, 브라우저에서는 저장된 원본 문자열(없으면 null) */
function useRaw(read: () => string | null) {
  return useSyncExternalStore<string | null | undefined>(subscribe, read, () => undefined);
}

/* ---------- 더미 인증 (MVP) ---------- */
const USER_KEY = "ap_user";

export interface User {
  id: string;
  name: string;
  team: string;
}

const readUser = () => sessionStorage.getItem(USER_KEY) ?? localStorage.getItem(USER_KEY);

/** undefined: 확인 전, null: 로그인 안 됨 */
export function useStoredUser(): User | null | undefined {
  const raw = useRaw(readUser);
  return useMemo(() => (raw === undefined ? undefined : raw ? (JSON.parse(raw) as User) : null), [raw]);
}

export function login(id: string, keep: boolean): User {
  const user: User = { id, name: id.split("@")[0] || id, team: "영업1팀" };
  const raw = JSON.stringify(user);
  sessionStorage.setItem(USER_KEY, raw);
  if (keep) localStorage.setItem(USER_KEY, raw);
  notify();
  return user;
}

export function logout() {
  sessionStorage.removeItem(USER_KEY);
  localStorage.removeItem(USER_KEY);
  notify();
}

/* ---------- 이전 작업(보고서) ---------- */
const JOBS_KEY = "ap_jobs";

export interface JobItem {
  modelId: string;
  label: string;
  category: string;
  spec: string;
  modelCode?: string;
  condition: Condition;
  /** 조건 요약 (구성품·OS·사양 변경 등) */
  notes?: string[];
  quantity: number;
  primary: SourceKey;
  unit: number;
  low: number;
  high: number;
  total: number;
}

export interface Job {
  id: string;
  title: string;
  memo: string;
  createdAt: string;
  author: string;
  items: JobItem[];
  total: number;
  /** 대시보드 다시 열기용 검색 조건 (URL 쿼리) */
  dashboard?: string;
}

const getJobs = () => JSON.parse(localStorage.getItem(JOBS_KEY) ?? "[]") as Job[];
const readJobs = () => localStorage.getItem(JOBS_KEY);

/** undefined: 불러오기 전 */
export function useJobs(): Job[] | undefined {
  const raw = useRaw(readJobs);
  return useMemo(() => (raw === undefined ? undefined : (JSON.parse(raw ?? "[]") as Job[])), [raw]);
}

export function saveJob(job: Omit<Job, "id" | "createdAt">): Job {
  const full: Job = { ...job, id: crypto.randomUUID().slice(0, 8), createdAt: new Date().toISOString() };
  localStorage.setItem(JOBS_KEY, JSON.stringify([full, ...getJobs()]));
  notify();
  return full;
}

export function deleteJob(id: string) {
  localStorage.setItem(JOBS_KEY, JSON.stringify(getJobs().filter((j) => j.id !== id)));
  notify();
}

/* ---------- 보고서 바구니 (페이지 이동 사이에도 유지) ---------- */
const BASKET_KEY = "ap_basket";
const readBasket = () => localStorage.getItem(BASKET_KEY);
const getBasket = () => JSON.parse(readBasket() ?? "[]") as JobItem[];

export function useBasket(): JobItem[] {
  const raw = useRaw(readBasket);
  return useMemo(() => (raw ? (JSON.parse(raw) as JobItem[]) : []), [raw]);
}
export function addToBasket(item: JobItem) {
  localStorage.setItem(BASKET_KEY, JSON.stringify([...getBasket(), item]));
  notify();
}
export function removeFromBasket(index: number) {
  localStorage.setItem(BASKET_KEY, JSON.stringify(getBasket().filter((_, i) => i !== index)));
  notify();
}
export function clearBasket() {
  localStorage.removeItem(BASKET_KEY);
  notify();
}

/* ---------- 토스트 ---------- */
export function toast(message: string) {
  window.dispatchEvent(new CustomEvent("ap-toast", { detail: message }));
}
