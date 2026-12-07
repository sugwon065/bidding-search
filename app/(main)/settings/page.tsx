"use client";

import { ChevronRight, Database, Bell, Percent, UserCog, Users } from "lucide-react";
import { Card } from "@/components/ui";
import { toast } from "@/lib/client-store";

const GROUPS = [
  {
    title: "시세 데이터",
    items: [
      { icon: Database, label: "시세표 업로드", desc: "회사 거래 이력·거래처 단가표(엑셀/CSV) 등록" },
      { icon: Percent, label: "보정 기준 관리", desc: "상태 등급·구성품·수량별 가감 비율 설정" },
    ],
  },
  {
    title: "계정",
    items: [
      { icon: UserCog, label: "내 계정 관리", desc: "이름·소속·비밀번호 변경" },
      { icon: Users, label: "사용자 관리", desc: "영업담당자 계정 추가·권한 설정" },
      { icon: Bell, label: "알림 설정", desc: "주력 품목 시세 급변 알림" },
    ],
  },
];

export default function SettingsPage() {
  return (
    <>
      <section className="mt-2 md:mt-6">
        <h1 className="text-[28px] font-extrabold md:text-[36px] tracking-[-0.03em]">설정</h1>
        <p className="mt-2 text-sm text-sub md:text-base">시세 데이터와 계정을 관리해요.</p>
      </section>

      <div className="mt-6 grid gap-5 md:mt-10 md:gap-8 md:grid-cols-2">
        {GROUPS.map((g) => (
          <Card key={g.title} className="p-2 md:p-4">
            <h2 className="px-5 pb-2 pt-4 text-sm font-bold text-mute">{g.title}</h2>
            {g.items.map(({ icon: Icon, label, desc }) => (
              <button
                key={label}
                onClick={() => toast(`${label} 기능은 준비 중입니다`)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-3.5 md:gap-4 md:px-5 md:py-4 text-left transition hover:bg-field"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#fff1e8] text-brand">
                  <Icon className="h-6 w-6" />
                </span>
                <span className="flex-1">
                  <span className="block font-bold">{label}</span>
                  <span className="text-sm text-mute">{desc}</span>
                </span>
                <span className="hidden rounded-full bg-field px-2.5 py-1 text-xs font-semibold text-mute sm:inline">준비 중</span>
                <ChevronRight className="h-5 w-5 text-[#cdc6c1]" />
              </button>
            ))}
          </Card>
        ))}
      </div>
    </>
  );
}
