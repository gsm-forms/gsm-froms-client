"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { FORM_STATUS_LABEL } from "@/lib/form-status";
import { formatDate, formatDateTime } from "@/lib/format";
import { useMyResponses, type MyResponse } from "@/lib/my-responses";
import { errorMessage } from "@/lib/publishing";
import { cn } from "@/lib/utils";

const isClosed = (r: MyResponse) => r.status === "CLOSED" || r.status === "ARCHIVED";
const href = (r: MyResponse) => `/forms/${r.formId}/submission`;
const note = (r: MyResponse) => (isClosed(r) ? "마감되어 답변을 수정할 수 없어요." : "내 제출을 보고 고칠 수 있어요.");

const times = (r: MyResponse) => `${formatDateTime(r.submittedAt)} 제출${r.closeAt ? ` · ${formatDate(r.closeAt)} 마감` : ""}`;
const owner = (r: MyResponse) => (r.owner?.name ? `만든 사람: ${r.owner.name}` : null);

/** 피그마 H4 카드: 진행 바 없이 제출·마감 시각, 만든 사람, 안내 한 줄 */
function JoinedCard({ r }: { r: MyResponse }) {
  const closed = isClosed(r);
  return (
    <Link
      href={href(r)}
      className={cn(
        "flex h-60 flex-col gap-4 rounded-2xl border p-6 transition-shadow hover:shadow-hover",
        closed ? "border-border-input bg-closed-bg" : "border-border bg-surface",
      )}
    >
      <div className="flex flex-col gap-1.5">
        <span className="text-caption text-text-secondary">{FORM_STATUS_LABEL[r.status]}</span>
        <h3 className="truncate text-body font-semibold">{r.formTitle}</h3>
        <p className="truncate text-body-small text-text-secondary">{times(r)}</p>
        {owner(r) ? <p className="truncate text-body-small text-text-secondary">{owner(r)}</p> : null}
      </div>
      <div className="flex-1" />
      <p className={cn("border-t pt-4 text-[14px] leading-5", closed ? "border-border-input" : "border-border")}>{note(r)}</p>
    </Link>
  );
}

function JoinedRow({ r }: { r: MyResponse }) {
  return (
    <li>
      <Link href={href(r)} className="flex items-center gap-4 px-6 py-4 hover:bg-canvas">
        <span className="w-20 shrink-0 text-caption text-text-secondary">{FORM_STATUS_LABEL[r.status]}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-semibold">{r.formTitle}</span>
          <span className="block truncate text-body-small text-text-secondary">{[times(r), owner(r)].filter(Boolean).join(" · ")}</span>
        </span>
        <span className="hidden shrink-0 text-[14px] leading-5 font-medium sm:block">{note(r)}</span>
      </Link>
    </li>
  );
}

/** 홈 "참여한 폼" 탭 */
export function JoinedForms({ view, empty }: { view: "grid" | "list"; empty: ReactNode }) {
  const { data, error, isPending } = useMyResponses(true);
  if (isPending) return <p className="py-20 text-center text-body-small text-muted">불러오는 중…</p>;
  if (error || !data) return <p className="py-20 text-center text-body-small text-error">{errorMessage(error)}</p>;
  if (data.length === 0) return <>{empty}</>;
  if (view === "list") {
    return (
      <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
        {data.map((r) => (
          <JoinedRow key={r.responseId} r={r} />
        ))}
      </ul>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
      {data.map((r) => (
        <JoinedCard key={r.responseId} r={r} />
      ))}
    </div>
  );
}
