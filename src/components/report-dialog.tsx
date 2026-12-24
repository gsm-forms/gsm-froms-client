"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { REPORT_REASONS, useReportForm, type ReportReason } from "@/lib/report";
import { cn } from "@/lib/utils";

/** 피그마 O18 신고하기 */
export function ReportDialog({ formId, open, onOpenChange }: { formId: number; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px]">
        <ReportForm formId={formId} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ReportForm({ formId, onClose }: { formId: number; onClose: () => void }) {
  const report = useReportForm(formId);
  const [reason, setReason] = useState<ReportReason>("IMPERSONATION");
  const [detail, setDetail] = useState("");

  const submit = async () => {
    try {
      await report.mutateAsync({ reason, ...(detail.trim() && { detail: detail.trim() }) });
      onClose();
      toast("신고가 접수됐어요. 처리 상태는 알림에서 확인할 수 있어요.");
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "신고하지 못했어요");
    }
  };

  return (
    <div aria-busy={report.isPending}>
      <DialogTitle>이 폼을 신고할까요?</DialogTitle>
      <DialogDescription className="mt-1">누가 신고했는지는 만든 사람에게 알리지 않아요.</DialogDescription>
      <fieldset className="mt-6">
        <legend className="text-label">신고 이유</legend>
        <div className="mt-3 flex flex-col gap-1">
          {REPORT_REASONS.map((r) => (
            <label key={r.value} className="flex h-11 cursor-pointer items-center gap-2 text-body-small">
              <input type="radio" name="report-reason" className="peer sr-only" checked={reason === r.value} onChange={() => setReason(r.value)} />
              <span
                aria-hidden
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full border border-border-input peer-focus-visible:outline-2 peer-focus-visible:outline-brand",
                  reason === r.value && "border-brand",
                )}
              >
                {reason === r.value && <span className="size-2.5 rounded-full bg-brand" />}
              </span>
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor="report-detail" className="mt-4 block text-label">
        자세한 내용 (선택)
      </label>
      <textarea
        id="report-detail"
        rows={3}
        maxLength={1000}
        value={detail}
        onChange={(e) => setDetail(e.target.value)}
        placeholder="무엇이 문제인지 적어 주세요."
        className="mt-3 w-full resize-none rounded-md border border-border-input bg-surface px-4 py-3 text-body placeholder:text-placeholder hover:border-border-strong focus-visible:border-brand"
      />
      <div className="mt-6 flex justify-end gap-2">
        <DialogClose asChild>
          <Button variant="secondary" disabled={report.isPending}>
            취소
          </Button>
        </DialogClose>
        <Button disabled={report.isPending} onClick={submit}>
          {report.isPending ? "보내는 중…" : "신고하기"}
        </Button>
      </div>
    </div>
  );
}
