"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Backdrop } from "@/components/brand";
import { Header } from "@/components/header";
import { useStoredUser, type User } from "@/lib/client-store";
import { UserContext } from "@/lib/user-context";
import { MOBILE_HOME, useIsPhone } from "@/lib/device";
import { cn } from "@/lib/utils";

const PENDING_USER: User = { id: "", name: "", team: "" };

/**
 * 로그인 확인 전에도 화면 골격은 렌더링하고(서버 프리렌더·즉시 이동용) 보이지만 않게 둡니다.
 * 로그인 안 된 상태가 확인되면 /login 으로 보냅니다.
 */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useStoredUser();
  const phone = useIsPhone();

  useEffect(() => {
    if (user === null) router.replace("/login");
    // 휴대폰에서는 사진 검색 화면만 씁니다.
    else if (phone) router.replace(MOBILE_HOME);
  }, [user, phone, router]);

  return (
    <UserContext.Provider value={user ?? PENDING_USER}>
      <Backdrop />
      <div className={cn("flex min-h-screen flex-col transition-opacity duration-200 md:h-full md:min-h-0", user && phone === false ? "opacity-100" : "pointer-events-none opacity-0")}>
        <Suspense fallback={<div className="h-[112px]" />}>
          <Header user={user ?? PENDING_USER} />
        </Suspense>
        <main className="w-full px-4 pb-32 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-12 md:pb-10">
          <Suspense fallback={null}>{children}</Suspense>
        </main>
      </div>
    </UserContext.Provider>
  );
}
