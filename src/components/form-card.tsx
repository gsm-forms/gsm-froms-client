import { MoreVertical } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FORM_STATUS_LABEL, type FormStatus } from "@/lib/form-status";
import { cn } from "@/lib/utils";

type Props = {
  href: string;
  status: FormStatus;
  title: string;
  /** 예: "2학년 대상 · 12월 11일 마감" */
  meta: string;
  /** 메타 아래 작은 글씨. 예: "조회자 · 박서연 소유" */
  roleLine?: string;
  /** 카드 아래 왼쪽 문구. 예: "응답 137 / 203명", "2분 전 저장" */
  summary?: string;
  /** 응답 수와 대상 수. 대상이 없으면 진행 바를 비워 둔다 */
  responseCount?: number;
  targetCount?: number;
  /** 카드 아래 오른쪽 문구. 예: "12월 15일 09:00 게시" */
  note?: string;
  /** 오른쪽 위 ⋮ 메뉴 안에 넣을 DropdownMenuItem들. 없으면 ⋮ 버튼을 그리지 않는다 */
  menu?: ReactNode;
};

/** 피그마 GSM/Form card: 높이 224, 모서리 16, 안쪽 24. 마감·보관된 폼은 회색 바탕 */
export function FormCard({ href, status, title, meta, roleLine, summary, responseCount, targetCount, note, menu }: Props) {
  const closed = status === "CLOSED" || status === "ARCHIVED";
  const showProgress = status !== "DRAFT";
  const percent = targetCount ? Math.min(100, Math.round(((responseCount ?? 0) / targetCount) * 100)) : 0;
  const left =
    summary ??
    (targetCount ? `응답 ${responseCount ?? 0} / ${targetCount}명` : responseCount !== undefined ? `응답 ${responseCount}명` : undefined);
  return (
    <div
      className={cn(
        "relative flex h-56 flex-col gap-4 rounded-2xl border p-6 transition-shadow hover:shadow-hover",
        closed ? "border-border-input bg-closed-bg" : "border-border bg-surface",
      )}
    >
      <Link href={href} className="absolute inset-0 rounded-2xl" aria-label={title} />
      <div className="flex flex-col gap-1.5 pr-7">
        <span className="text-caption text-text-secondary">{FORM_STATUS_LABEL[status]}</span>
        <h3 className="truncate text-body font-semibold">{title}</h3>
        <p className="text-body-small text-text-secondary">{meta}</p>
        {roleLine && <p className="text-caption text-text-secondary">{roleLine}</p>}
      </div>
      <div className="flex-1" />
      <div className="h-1 shrink-0">
        {showProgress && (
          <div className={cn("h-full overflow-hidden rounded-full", closed ? "bg-border-input" : "bg-neutral-bg")}>
            <div className="h-full rounded-full bg-muted" style={{ width: `${percent}%` }} />
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-4 pt-2 text-[14px] leading-5">
        <span className={cn("font-medium", closed ? "text-text-secondary" : "text-text")}>{left}</span>
        {note && <span className="font-semibold">{note}</span>}
      </div>
      {menu && (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="더보기"
            className="absolute top-[11px] right-[11px] grid size-10 place-items-center rounded-md text-text outline-none hover:bg-disabled data-[state=open]:bg-disabled"
          >
            <MoreVertical className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className="w-[242px]">
            {menu}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
