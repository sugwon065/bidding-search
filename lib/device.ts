"use client";

import { useSyncExternalStore } from "react";

/** 휴대폰 폭(768px 미만) 판단. 모바일 미리보기(iframe, 390px)도 여기에 해당합니다. */
const QUERY = "(max-width: 767px)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** undefined = 아직 모름(서버 렌더), true = 휴대폰, false = PC */
export function useIsPhone(): boolean | undefined {
  return useSyncExternalStore<boolean | undefined>(subscribe, () => window.matchMedia(QUERY).matches, () => undefined);
}

export const isPhoneNow = () => typeof window !== "undefined" && window.matchMedia(QUERY).matches;

/** 모바일은 사진 검색 한 화면만 씁니다. */
export const MOBILE_HOME = "/m";
