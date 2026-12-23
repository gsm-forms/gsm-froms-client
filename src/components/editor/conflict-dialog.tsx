"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import type { FormEditor } from "@/lib/editor";

/** 다른 곳에서 폼이 먼저 바뀌어 저장이 거절됐을 때, 내 변경을 어떻게 할지 고르게 한다 */
export function ConflictDialog({ editor }: { editor: FormEditor }) {
  const { conflict, dismissConflict } = editor;
  return (
    <Dialog open={!!conflict} onOpenChange={(open) => !open && dismissConflict()}>
      <DialogContent>
        <DialogTitle>다른 곳에서 먼저 수정했어요</DialogTitle>
        <DialogDescription>
          화면은 최신 내용으로 바꿨어요. 방금 저장하려던 변경은 반영되지 않았어요.
        </DialogDescription>
        {conflict && conflict.changes.length > 0 && (
          <dl className="mt-4 space-y-2 rounded-md bg-canvas p-4 text-body-small">
            {conflict.changes.map(([label, value]) => (
              <div key={label} className="flex gap-3">
                <dt className="w-24 shrink-0 text-text-secondary">{label}</dt>
                <dd className="min-w-0 break-words">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <DialogFooter>
          <Button variant="secondary" onClick={dismissConflict}>
            최신 내용 유지
          </Button>
          <Button
            onClick={() => {
              const retry = conflict?.retry;
              dismissConflict();
              retry?.();
            }}
          >
            내 변경 다시 적용
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
