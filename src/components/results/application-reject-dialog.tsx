"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/** 반려 사유를 받는다. 서버가 사유를 필수로 요구한다 (최대 1000자) */
export function ApplicationRejectDialog({
  name,
  pending,
  onCancel,
  onConfirm,
}: {
  name: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-w-[480px]">
        <DialogTitle>{name}님의 신청을 반려할까요?</DialogTitle>
        <DialogDescription className="mt-1">반려 사유는 꼭 적어야 해요. 나중에 다시 승인할 수도 있어요.</DialogDescription>
        <label htmlFor="reject-reason" className="mt-6 block text-label">
          반려 사유
        </label>
        <textarea
          id="reject-reason"
          rows={4}
          maxLength={1000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="예: 정원이 다 찼어요."
          className="mt-3 w-full resize-none rounded-md border border-border-input bg-surface px-4 py-3 text-body placeholder:text-placeholder hover:border-border-strong focus-visible:border-brand"
        />
        <div className="mt-6 flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="secondary" disabled={pending}>
              취소
            </Button>
          </DialogClose>
          <Button disabled={pending || !trimmed} onClick={() => onConfirm(trimmed)}>
            {pending ? "반려하는 중…" : "반려하기"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
