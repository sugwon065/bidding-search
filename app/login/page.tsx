"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { Backdrop, Logo } from "@/components/brand";
import { ViewToggle } from "@/components/view-switcher";
import { MOBILE_HOME, isPhoneNow } from "@/lib/device";
import { Button, fieldClass } from "@/components/ui";
import { login, toast, useStoredUser } from "@/lib/client-store";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [keep, setKeep] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const existing = useStoredUser();
  useEffect(() => {
    if (existing) router.replace(isPhoneNow() ? MOBILE_HOME : "/");
  }, [existing, router]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim() || !pw) {
      setError("아이디와 비밀번호를 모두 입력해 주세요.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const user = login(id.trim(), keep);
      toast(`${user.name}님, 환영합니다`);
      router.replace(isPhoneNow() ? MOBILE_HOME : "/");
    }, 500);
  };

  return (
    <main className="relative grid min-h-screen items-center gap-10 px-4 py-8 md:h-full md:min-h-0 md:grid-cols-[1fr_480px] md:gap-24 md:px-28 md:py-12">
      <Backdrop />
      <ViewToggle className="absolute right-12 top-10" />

      {/* 브랜드 영역 */}
      <section className="hidden md:block">
        <Logo size={44} />
        <h1 className="mt-20 text-[52px] font-extrabold leading-[1.25] tracking-[-0.03em]">
          IT 자산 시세,
          <br />
          <span className="text-brand-gradient">검색 한 번이면 끝.</span>
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-sub">
          회사 시세 · 웹 시세를 한 화면에서 비교하고
          <br />
          적정 매입가를 바로 확인하세요.
        </p>

        <div className="mt-14 w-[520px] rounded-[20px] bg-white p-7 shadow-float">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-sub">삼성 갤럭시북3 NT750XFT · i5 · 2등급</p>
              <p className="mt-2 flex items-center gap-3 text-3xl font-extrabold">
                520,000원
                <span className="rounded-full bg-[#e0405f]/10 px-3 py-1 text-[13px] font-bold text-[#e0405f]">▼ 1.9%</span>
              </p>
            </div>
            <span className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand">● 회사 시세</span>
          </div>
          <svg viewBox="0 0 464 120" className="mt-4 w-full">
            <defs>
              <linearGradient id="lg-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f26f30" stopOpacity=".45" />
                <stop offset="1" stopColor="#f26f30" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M0 14 L46 20 L92 30 L138 34 L184 44 L230 50 L276 58 L322 64 L368 76 L416 84 L464 98 L464 120 L0 120Z" fill="url(#lg-area)" />
            <path d="M0 14 L46 20 L92 30 L138 34 L184 44 L230 50 L276 58 L322 64 L368 76 L416 84 L464 98" fill="none" stroke="#f26f30" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </div>
      </section>

      {/* 로그인 폼 */}
      <form onSubmit={onSubmit} className="rounded-3xl bg-white px-6 py-9 text-ink md:px-12 md:py-14 shadow-float">
        <div className="mb-8 md:hidden">
          <Logo />
          <p className="mt-5 text-[22px] font-extrabold leading-snug tracking-tight">
            IT 자산 시세, <span className="bg-brand-gradient bg-clip-text text-transparent">검색 한 번이면 끝.</span>
          </p>
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight">로그인</h2>
        <p className="mt-2 text-[15px] text-mute">영업 계정으로 로그인해 주세요.</p>

        <label className="mt-10 block text-sm font-bold text-[#373536]" htmlFor="id">아이디</label>
        <input id="id" className={cn(fieldClass, "mt-2.5")} placeholder="name@company.com" value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" />

        <label className="mt-6 block text-sm font-bold text-[#373536]" htmlFor="pw">비밀번호</label>
        <input id="pw" type="password" className={cn(fieldClass, "mt-2.5")} placeholder="비밀번호를 입력하세요" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />

        <div className="mt-5 flex items-center justify-between text-sm">
          <button type="button" onClick={() => setKeep(!keep)} className="flex cursor-pointer items-center gap-2 text-[#57524f]">
            <span className={cn("grid h-5 w-5 place-items-center rounded-md border transition", keep ? "border-brand bg-brand" : "border-line")}>
              {keep && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
            </span>
            로그인 유지
          </button>
          <button type="button" onClick={() => toast("관리자에게 비밀번호 초기화를 요청해 주세요")} className="cursor-pointer font-semibold text-brand">
            비밀번호 찾기
          </button>
        </div>

        {error && <p className="mt-5 text-sm font-semibold text-[#e5484d]">{error}</p>}

        <Button type="submit" disabled={loading} className="mt-8 h-[58px] w-full text-[17px]">
          {loading ? "로그인 중..." : <>로그인 <ArrowRight className="h-5 w-5" /></>}
        </Button>

        <p className="mt-10 text-center text-[13px] text-[#b3ada9]">
          계정이 없으신가요? <span className="font-bold text-brand">관리자에게 요청</span>
        </p>
        <p className="mt-3 text-center text-xs text-[#cdc6c1]">MVP 데모: 아무 아이디·비밀번호로 로그인됩니다</p>
      </form>
    </main>
  );
}
