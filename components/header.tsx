"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand";
import { ViewToggle } from "@/components/view-switcher";
import { logout, type User } from "@/lib/client-store";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/search", label: "시세 검색" },
  { href: "/history", label: "이전 작업" },
  { href: "/settings", label: "설정" },
];

export function Header({ user }: { user: User }) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <header className="no-print flex w-full shrink-0 items-center justify-between px-4 py-5 md:px-12 md:py-7">
      <div className="flex items-center gap-10">
        <Link href="/">
          <Logo size={36} className="md:hidden" />
          <Logo className="hidden md:flex" />
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                pathname.startsWith(n.href) || (n.href === "/search" && pathname.startsWith("/dashboard")) ? "bg-brand-soft text-brand" : "text-sub hover:text-brand",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-3">
      <ViewToggle />
      <div className="flex items-center gap-3 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-3 sm:pr-4">
        <span className="bg-brand-gradient grid h-8 w-8 place-items-center rounded-full text-sm font-extrabold text-white">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden text-sm font-semibold sm:inline">
          {user.name} · {user.team}
        </span>
        <button
          title="로그아웃"
          onClick={() => {
            logout();
            router.replace("/login");
          }}
          className="ml-1 cursor-pointer text-sub transition hover:text-brand"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
      </div>
    </header>
  );
}
