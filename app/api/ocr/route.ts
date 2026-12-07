import { DEMO_FIELDS, DEMO_PHOTOS, buildResult } from "@/lib/ocr";

/**
 * 사진 → 항목 정리 → 모델 매칭.
 * MVP에서는 실제 판독 대신 시연용 판독 결과(DEMO_FIELDS)를 씁니다.
 * 실제 OCR을 붙일 때는 판독 부분만 바꾸면 되고, 매칭·자동 반영(buildResult)은 그대로 씁니다.
 */
export async function POST() {
  await new Promise((r) => setTimeout(r, 2200));
  return Response.json(buildResult(DEMO_PHOTOS, DEMO_FIELDS));
}
