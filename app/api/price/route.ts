import { z } from "zod";
import { findModel } from "@/data/models";
import { calculatePrice } from "@/lib/pricing";

const schema = z.object({
  modelId: z.string().min(1),
  optionId: z.string().min(1),
  condition: z.enum(["1", "2", "3", "4", "5"]),
  accessories: z.object({ main: z.boolean(), box: z.boolean(), manual: z.boolean() }),
  os: z.enum(["genuine", "unactivated", "none"]),
  ramGB: z.number().int().min(1).max(4096).optional(),
  storage: z.object({ gb: z.number().int().min(1).max(100000), type: z.enum(["SSD", "HDD"]) }).optional(),
  quantity: z.number().int().min(1).max(100000),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "입력값을 확인해 주세요." }, { status: 400 });
  }
  const model = findModel(parsed.data.modelId);
  const option = model?.options.find((o) => o.id === parsed.data.optionId);
  if (!model || !option) {
    return Response.json({ error: "등록되지 않은 모델입니다." }, { status: 404 });
  }
  if (model.dummy) {
    return Response.json({ error: "시연용 더미 모델이라 시세를 조회할 수 없어요. (조회 가능: 삼성 갤럭시북3 NT750XFT)" }, { status: 422 });
  }
  return Response.json(calculatePrice(model, option, parsed.data));
}
