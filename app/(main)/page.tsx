"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, History, Search, SlidersHorizontal } from "lucide-react";
import { useUser } from "@/lib/user-context";

const noopSubscribe = () => () => {};

export default function MenuPage() {
  const user = useUser();
  const today = useSyncExternalStore(
    noopSubscribe,
    () => new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" }),
    () => "",
  );

  return (
    <>
      <section className="mt-4 md:mt-16">
        <p className="text-sm text-sub md:text-lg">{today}</p>
        <h1 className="mt-2 text-[28px] font-extrabold md:mt-3 md:text-[44px] tracking-[-0.03em]">안녕하세요, {user.name}님 👋</h1>
        <p className="mt-2 text-[15px] text-sub md:mt-3 md:text-[19px]">오늘은 어떤 자산의 시세를 확인할까요?</p>
      </section>

      <section className="mt-8 grid grid-cols-2 gap-4 md:mt-16 md:gap-8 md:grid-cols-[600fr_320fr_312fr]">
        <Link
          href="/search"
          className="bg-brand-gradient group relative col-span-2 text-white flex min-h-[250px] flex-col overflow-hidden rounded-[28px] p-7 md:min-h-[420px] md:col-span-1 md:p-11 shadow-float transition hover:-translate-y-1"
        >
          <span className="absolute -right-24 -top-24 h-[300px] w-[300px] rounded-full bg-white/7" />
          <span className="absolute -bottom-24 right-4 h-[180px] w-[180px] rounded-full bg-white/6" />
          <span className="grid h-14 w-14 place-items-center rounded-[18px] bg-white/18 md:h-[76px] md:w-[76px] md:rounded-[20px]">
            <Search className="h-7 w-7 md:h-9 md:w-9" strokeWidth={2.6} />
          </span>
          <span className="mt-auto pt-6 text-[28px] font-extrabold md:text-[40px] tracking-tight">시세 검색</span>
          <span className="mt-1 text-sm text-[#ffe7d9] md:mt-2 md:text-lg">모델·사양·상태로 예상 매입가 조회</span>
          <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-3 text-sm md:mt-9 md:px-7 md:py-3.5 md:text-base font-extrabold text-[#f26f30] transition group-hover:gap-3">
            검색 시작 <ArrowRight className="h-5 w-5" />
          </span>
        </Link>

        <MenuCard href="/history" icon={<History className="h-9 w-9" />} title="이전 작업" desc="조회 기록 · 보고서 다시 보기" />
        <MenuCard href="/settings" icon={<SlidersHorizontal className="h-9 w-9" />} title="설정" desc="시세표 · 계정 관리" />
      </section>
    </>
  );
}

function MenuCard({ href, icon, title, desc }: { href: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Link href={href} className="group flex min-h-[190px] flex-col rounded-[24px] bg-white p-5 md:min-h-[420px] md:rounded-[28px] md:p-11 text-ink shadow-float transition hover:-translate-y-1">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff1e8] text-brand md:h-[76px] md:w-[76px] md:rounded-[20px] [&>svg]:h-6 [&>svg]:w-6 md:[&>svg]:h-9 md:[&>svg]:w-9">{icon}</span>
      <span className="mt-auto pt-4 text-xl font-extrabold md:text-[32px] tracking-tight">{title}</span>
      <span className="mt-1 text-xs text-mute md:mt-2 md:text-base">{desc}</span>
      <ArrowRight className="mt-3 ml-auto h-5 w-5 md:mt-9 md:h-7 md:w-7 text-brand transition group-hover:translate-x-1" />
    </Link>
  );
}
