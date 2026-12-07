import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/toaster";
import { ViewSwitcher } from "@/components/view-switcher";

export const metadata: Metadata = {
  title: "etners 자산 시세 · IT자산 시세 조회",
  description: "IT 불용·유휴자산 시세 조회 및 예상 매입가 산출",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full">
        <ViewSwitcher>{children}</ViewSwitcher>
        <Toaster />
      </body>
    </html>
  );
}
