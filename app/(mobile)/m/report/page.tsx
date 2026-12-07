import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";

/**
 * 시연용 모바일 보고서: 미리 만들어 둔 NT750XFT 보고서 PDF를 쪽별 이미지로 보여줍니다.
 * (휴대폰 브라우저는 PDF를 화면 안에 잘 못 띄우므로 이미지로 표시하고, 원본은 내려받기로 제공)
 */
const REPORT_PDF = "/reports/nt750xft-report.pdf";
const REPORT_NAME = "[시세 검토] 갤럭시북3 NT750XFT 매입 단가 검토.pdf";
const PAGES = [1, 2, 3, 4].map((n) => `/reports/pages/nt750xft-${n}.png`);

export default function MobileReportPage() {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Link href="/m" className="inline-flex items-center gap-1 text-sm font-semibold text-sub">
          <ArrowLeft className="h-4 w-4" /> 시세로
        </Link>
        <span className="text-xs text-mute">총 {PAGES.length}쪽</span>
      </div>
      <h1 className="text-[22px] font-extrabold leading-snug tracking-tight">
        갤럭시북3 NT750XFT
        <br />
        <span className="text-brand">매입 단가 검토 보고서</span>
      </h1>

      <div className="space-y-3">
        {PAGES.map((src, i) => (
          <figure key={src} className="overflow-hidden rounded-2xl bg-white shadow-float">
            <Image src={src} alt={`보고서 ${i + 1}쪽`} width={1191} height={1684} className="h-auto w-full" priority={i === 0} />
            <figcaption className="border-t border-line py-1.5 text-center text-[11px] text-mute">
              {i + 1} / {PAGES.length}
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/92 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-lg">
        <a
          href={REPORT_PDF}
          download={REPORT_NAME}
          className="bg-brand-gradient flex h-14 items-center justify-center gap-2 rounded-2xl text-base font-extrabold text-white shadow-lg shadow-brand/30"
        >
          <Download className="h-5 w-5" /> PDF 내려받기
        </a>
      </div>
    </section>
  );
}
