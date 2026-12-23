import { MoreVertical } from "lucide-react";
import Link from "next/link";
import { FORM_STATUS_LABEL, type FormStatus } from "@/lib/form-status";
import { cn } from "@/lib/utils";

type Props = {
  href: string;
  status: FormStatus;
  title: string;
  /** 예: "2학년 대상 · 12월 11일 마감" */
  meta: string;
  /** 응답 수와 대상 수. 대상이 없으면 진행 바를 숨긴다 */
  responseCount?: number;
  targetCount?: number;
  /** 카드 아래 오른쪽 문구. 예: "12월 15일 09:00 게시" */
  note?: string;
  onMenu?: () => void;
};

/** 피그마 GSM/Form card (404×224). 마감된 폼은 배경을 흐리게 */
export function FormCard({
  href,
  status,
  title,
  meta,
  responseCount,
  targetCount,
  note,
  onMenu,
}: Props) {
  const hasTarget = targetCount !== undefined && targetCount > 0;
  const percent = hasTarget
    ? Math.min(100, Math.round(((responseCount ?? 0) / targetCount) * 100))
    : 0;
  return (
    <div
      className={cn(
        "relative flex h-56 flex-col rounded-lg border border-border p-6 transition-shadow hover:shadow-hover",
        status === "CLOSED" || status === "ARCHIVED"
          ? "bg-closed-bg"
          : "bg-surface",
      )}
    >
      <Link href={href} className="absolute inset-0 rounded-lg" aria-label={title} />
      <div className="flex items-start justify-between">
        <span className="text-caption text-muted">{FORM_STATUS_LABEL[status]}</span>
        <button
          type="button"
          aria-label="더보기"
          onClick={onMenu}
          className="relative -m-1 rounded-md p-1 text-text hover:bg-disabled"
        >
          <MoreVertical className="size-5" />
        </button>
      </div>
      <h3 className="mt-1 text-body font-semibold">{title}</h3>
      <p className="mt-1 text-body-small text-text-secondary">{meta}</p>
      <div className="mt-auto">
        {hasTarget && (
          <div className="mb-4 h-1 rounded-full bg-disabled">
            <div
              className="h-full rounded-full bg-text-secondary"
              style={{ width: `${percent}%` }}
            />
          </div>
        )}
        <div className="flex items-center justify-between text-body-small font-medium">
          <span>
            {hasTarget ? `응답 ${responseCount ?? 0} / ${targetCount}명` : null}
          </span>
          {note && <span>{note}</span>}
        </div>
      </div>
    </div>
  );
}
