"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Backdrop, Logo } from "@/components/brand";
import { logout, useStoredUser } from "@/lib/client-store";
import { useIsPhone } from "@/lib/device";
import { cn } from "@/lib/utils";

/**
 * 모바일 전용 화면 (사진으로 시세 찾기만).
 * 로그인 안 됨 → /login, PC 폭 → 기존 PC 화면(/)으로 보냅니다.
 */
export default function MobileLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useStoredUser();
  const phone = useIsPhone();

  useEffect(() => {
    if (user === null) router.replace("/login");
    else if (phone === false) router.replace("/");
  }, [user, phone, router]);

  return (
    <>
      <Backdrop />
      <div className={cn("min-h-screen transition-opacity duration-200", user && phone ? "opacity-100" : "pointer-events-none opacity-0")}>
        <header className="no-print flex items-center justify-between px-4 pb-2 pt-4">
          <Logo size={32} />
          <div className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-2.5">
            <span className="bg-brand-gradient grid h-7 w-7 place-items-center rounded-full text-xs font-extrabold text-white">{user?.name.slice(0, 1).toUpperCase()}</span>
            <button
              title="로그아웃"
              onClick={() => {
                logout();
                router.replace("/login");
              }}
              className="cursor-pointer text-sub"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
        <main className="px-4 pb-28">{children}</main>
      </div>
    </>
  );
}
