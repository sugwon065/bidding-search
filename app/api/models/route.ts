import { MODELS } from "@/data/models";

/** 검색 화면용 모델 목록 (가격 정보 제외) */
export async function GET() {
  const models = MODELS.map(({ options, ...m }) => ({
    ...m,
    options: options.map(({ id, cpu, ramGB, storage, gpu, os }) => ({ id, cpu, ramGB, storage, gpu, os })),
  }));
  return Response.json({ models });
}
