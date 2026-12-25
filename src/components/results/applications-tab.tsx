"use client";

import { useState } from "react";
import { ApplicationRejectDialog } from "@/components/results/application-reject-dialog";
import { Pagination } from "@/components/results/pagination";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABEL,
  useApplications,
  useReview,
  type Application,
  type ApplicationStatus,
} from "@/lib/applications";
import { formatDateTime } from "@/lib/format";
import { errorMessage } from "@/lib/publishing";

const SIZE = 10;

const nameOf = (a: Application) => a.respondent?.name ?? "익명";

/** 이 상태에서 할 수 있는 검토 */
const canApprove = (s: ApplicationStatus) => s === "PENDING_REVIEW" || s === "WAITLISTED" || s === "REJECTED";
const canReject = (s: ApplicationStatus) => s === "PENDING_REVIEW" || s === "WAITLISTED" || s === "APPROVED";

/** 피그마 V7 결과 · 신청 명단. 승인·반려는 디자인에 없어서 관리 칸에 버튼으로 둔다 */
export function ApplicationsTab({ formId }: { formId: number }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<ApplicationStatus | undefined>();
  const [rejecting, setRejecting] = useState<Application | null>(null);
  const { data, error, isPending } = useApplications(formId, page, SIZE, status);
  const review = useReview(formId);

  const run = async (a: Application, decision: "APPROVE" | "REJECT", reason?: string) => {
    try {
      await review.mutateAsync({ responseId: a.responseId, decision, reason });
      setRejecting(null);
      toast(decision === "APPROVE" ? `${nameOf(a)}님의 신청을 승인했어요` : `${nameOf(a)}님의 신청을 반려했어요`);
    } catch (e) {
      toast(
        e instanceof ApiError && e.code === "NO_CAPACITY"
          ? "정원이 차서 승인할 수 없어요. 선택지 정원을 늘리면 승인할 수 있어요"
          : e instanceof ApiError
            ? e.message
            : "처리하지 못했어요",
      );
    }
  };

  if (isPending) return <p className="py-16 text-center text-body-small text-muted">불러오는 중…</p>;
  if (error || !data) return <p className="py-16 text-center text-body-small text-error">{errorMessage(error)}</p>;
  const lastPage = Math.max(1, Math.ceil(data.meta.totalCount / SIZE));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          size="sm"
          aria-label="상태"
          className="w-[160px]"
          value={status ?? "ALL"}
          onValueChange={(v) => {
            setStatus(v === "ALL" ? undefined : (v as ApplicationStatus));
            setPage(1);
          }}
          options={[{ value: "ALL", label: "상태 전체" }, ...APPLICATION_STATUSES.map((s) => ({ value: s, label: APPLICATION_STATUS_LABEL[s] }))]}
        />
        <span className="ml-auto text-caption text-text-secondary">총 {data.meta.totalCount}건</span>
      </div>

      {data.items.length === 0 ? (
        <p className="py-16 text-center text-body-small text-muted">{status ? "해당하는 신청이 없어요" : "아직 들어온 신청이 없어요"}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr className="flex h-12 items-center gap-4 border-b border-border px-8 text-left text-body-small text-text-secondary">
                <th className="min-w-[120px] flex-1 font-medium">이름</th>
                <th className="w-[100px] shrink-0 font-medium">학번</th>
                <th className="w-[200px] shrink-0 font-medium">접수 시각</th>
                <th className="w-[100px] shrink-0 font-medium">상태</th>
                <th className="w-[160px] shrink-0 text-right font-medium">관리</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a.responseId} className="flex h-14 items-center gap-4 border-b border-border px-8 text-body-small last:border-b-0">
                  <td className="min-w-[120px] flex-1 truncate">{nameOf(a)}</td>
                  <td className="w-[100px] shrink-0 text-text-secondary">{a.respondent?.studentNumber ?? "—"}</td>
                  <td className="w-[200px] shrink-0 text-text-secondary">{formatDateTime(a.submittedAt)}</td>
                  <td className="w-[100px] shrink-0 text-badge text-neutral">{APPLICATION_STATUS_LABEL[a.status]}</td>
                  <td className="flex w-[160px] shrink-0 justify-end gap-1">
                    {canApprove(a.status) && (
                      <Button variant="ghost" size="sm" className="font-medium" disabled={review.isPending} onClick={() => run(a, "APPROVE")}>
                        승인
                      </Button>
                    )}
                    {canReject(a.status) && (
                      <Button variant="ghost" size="sm" className="font-medium text-error" disabled={review.isPending} onClick={() => setRejecting(a)}>
                        반려
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {lastPage > 1 && <Pagination page={page} lastPage={lastPage} onChange={setPage} />}

      {rejecting && (
        <ApplicationRejectDialog
          name={nameOf(rejecting)}
          pending={review.isPending}
          onCancel={() => setRejecting(null)}
          onConfirm={(reason) => run(rejecting, "REJECT", reason)}
        />
      )}
    </div>
  );
}
