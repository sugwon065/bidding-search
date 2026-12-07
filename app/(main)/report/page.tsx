import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";

/** 시연용: 미리 만들어 둔 NT750XFT 매입 단가 검토 보고서(PDF)를 그대로 보여줍니다. */
const REPORT_PDF = "/reports/nt750xft-report.pdf";
const REPORT_NAME = "[시세 검토] 갤럭시북3 NT750XFT 매입 단가 검토.pdf";

export default function ReportPage() {
  return (
    <div className="flex h-full flex-col">
      <section className="flex shrink-0 items-center justify-between gap-6">
        <div className="flex items-center gap-2 text-sm text-sub">
          <Link href="/dashboard?m=nt750xft&o=a51a&c=1&acc=111&os=genuine&q=1" className="inline-flex items-center gap-1 font-semibold hover:text-brand">
            <ArrowLeft className="h-4 w-4" /> 대시보드
          </Link>
          <span>/</span>
          <span className="font-semibold text-ink">삼성 갤럭시북3 NT750XFT 매입 단가 검토 보고서</span>
        </div>
        <a
          href={REPORT_PDF}
          download={REPORT_NAME}
          className="bg-brand-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand/25 transition hover:brightness-110"
        >
          <Download className="h-4 w-4" /> PDF 내려받기
        </a>
      </section>

      <div className="mt-5 min-h-0 flex-1 overflow-hidden rounded-3xl bg-white shadow-float">
        <iframe src={`${REPORT_PDF}#view=FitH`} title="매입 단가 검토 보고서" className="h-full w-full" />
      </div>
    </div>
  );
}
