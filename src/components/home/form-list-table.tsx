import { MoreVertical } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FORM_STATUS_LABEL } from "@/lib/form-status";
import { formatAgo, formatDate, formatDateTime, formatDateWeek } from "@/lib/format";
import type { FormSummary } from "@/lib/forms";
import { cn } from "@/lib/utils";

// 피그마 H1-L: 열은 제목, 상태, 응답 대상, 마감, 응답 순서.
// 좁은 화면에서는 응답 대상·마감부터 숨기고, 휴대폰에서는 상태와 응답 수를 제목 아래 한 줄로 옮긴다
const COLS = {
  status: "w-24 shrink-0 max-sm:hidden",
  audience: "w-[88px] shrink-0 max-lg:hidden",
  close: "w-[120px] shrink-0 max-md:hidden",
  response: "w-[152px] shrink-0 max-sm:hidden max-lg:w-20",
};

function subtitle(form: FormSummary, now: number) {
  switch (form.status) {
    case "DRAFT":
      return `${formatAgo(form.updatedAt, now)} 저장`;
    case "SCHEDULED":
      return form.openAt ? `${formatDateTime(form.openAt)} 게시 예정` : "게시 예정";
    case "CLOSED":
    case "ARCHIVED":
      return form.closeAt ? `${formatDate(form.closeAt)} 마감됨` : FORM_STATUS_LABEL[form.status];
    default:
      return `${formatAgo(form.updatedAt, now)} 수정`;
  }
}

function responses(form: FormSummary) {
  if (form.status === "DRAFT" || form.status === "SCHEDULED") return "—";
  return form.targetCount ? `${form.responseCount} / ${form.targetCount}` : `${form.responseCount}`;
}

type RowProps = { form: FormSummary; href: string; now: number; menu?: ReactNode };

function Row({ form, href, now, menu }: RowProps) {
  const closed = form.status === "CLOSED" || form.status === "ARCHIVED";
  const dim = closed ? "text-muted" : "text-text-secondary";
  return (
    <div
      className={cn(
        "relative flex items-center gap-4 border-b border-border px-7 py-4 last:border-b-0 max-sm:gap-2 max-sm:py-3 max-sm:pr-2 max-sm:pl-5",
        closed ? "bg-closed-bg" : "hover:bg-canvas",
      )}
    >
      <Link href={href} className="absolute inset-0" aria-label={form.title} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className={cn("truncate text-[14px] leading-5 font-semibold", closed ? "text-text-secondary" : "text-text")}>{form.title}</p>
        <p className={cn("truncate text-caption", closed ? "text-muted" : "text-text-secondary")}>
          <span className="font-semibold sm:hidden">{FORM_STATUS_LABEL[form.status]} · </span>
          {responses(form) !== "—" && <span className="sm:hidden">응답 {responses(form)} · </span>}
          {form.closeAt && !closed && <span className="md:hidden">{formatDateWeek(form.closeAt)} 마감 · </span>}
          {subtitle(form, now)}
        </p>
      </div>
      <p className={cn(COLS.status, "text-[12px] leading-4 font-semibold", dim)}>{FORM_STATUS_LABEL[form.status]}</p>
      <p className={cn(COLS.audience, "truncate text-body-small", dim)}>{form.audienceLabel ?? "미정"}</p>
      <p className={cn(COLS.close, "text-body-small", dim)}>{form.closeAt ? formatDateWeek(form.closeAt) : "미정"}</p>
      <p className={cn(COLS.response, "text-[14px] leading-5 font-medium", closed ? "text-text-secondary" : "text-text")}>{responses(form)}</p>
      <div className="relative size-10 shrink-0">
        {menu && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="더보기"
              className="grid size-10 place-items-center rounded-lg text-text outline-none hover:bg-disabled data-[state=open]:bg-disabled"
            >
              <MoreVertical className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-[242px]">
              {menu}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}

/** 피그마 GSM/Form list header + GSM/Form list row. 행마다 더보기 메뉴가 필요해서 렌더 함수를 받는다 */
export function FormListTable({
  forms,
  hrefOf,
  menuOf,
}: {
  forms: FormSummary[];
  hrefOf: (form: FormSummary) => string;
  menuOf: (form: FormSummary) => ReactNode;
}) {
  const [now] = useState(() => Date.now());
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="flex items-center gap-4 border-b border-border px-7 py-3 text-caption text-muted max-sm:hidden">
        <p className="min-w-0 flex-1">제목</p>
        <p className={COLS.status}>상태</p>
        <p className={COLS.audience}>응답 대상</p>
        <p className={COLS.close}>마감</p>
        <p className={COLS.response}>응답</p>
        <div className="w-10 shrink-0" />
      </div>
      {forms.map((form) => (
        <Row key={form.id} form={form} href={hrefOf(form)} now={now} menu={menuOf(form)} />
      ))}
    </div>
  );
}
