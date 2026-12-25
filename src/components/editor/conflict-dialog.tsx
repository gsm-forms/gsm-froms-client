"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { displayValue, type FormEditor } from "@/lib/editor";

/** 충돌한 요청이 가리키는 항목(질문·섹션·폼 설정)의 지금 값. 화면은 이미 최신 내용으로 바뀐 뒤다 */
function currentOf(editor: FormEditor, path: string): Record<string, unknown> | undefined {
  const form = editor.form;
  if (!form) return undefined;
  const question = /\/questions\/(\d+)$/.exec(path);
  if (question) return form.questions.find((q) => q.id === Number(question[1]));
  const section = /\/sections\/(\d+)$/.exec(path);
  if (section) return form.sections.find((x) => x.id === Number(section[1]));
  if (path.endsWith("/settings")) return form.settings;
  return form;
}

/** 피그마 O17: 다른 곳에서 먼저 바뀌어 저장이 거절됐을 때, 내 수정과 최신 내용을 나란히 보여 주고 고르게 한다 */
export function ConflictDialog({ editor }: { editor: FormEditor }) {
  const { conflict, dismissConflict } = editor;
  const current = conflict ? currentOf(editor, conflict.path) : undefined;
  const rows = (conflict?.changes ?? []).map(([key, label, mine]) => ({ label, mine, latest: displayValue(current?.[key]) }));

  return (
    <Dialog open={!!conflict} onOpenChange={(open) => !open && dismissConflict()}>
      <DialogContent className="max-w-[720px]">
        <DialogTitle>다른 편집자의 변경이 있어요</DialogTitle>
        <DialogDescription>다른 편집자도 같은 내용을 고쳤어요. 남길 수정을 골라 주세요.</DialogDescription>
        {rows.length > 0 && (
          <div className="mt-6 overflow-hidden rounded-lg border border-border text-body-small">
            <div className="grid grid-cols-[88px_1fr_1fr] gap-x-4 bg-neutral-bg px-5 py-4">
              <span />
              <span className="text-label">내 수정</span>
              <span className="text-label">다른 편집자 수정</span>
            </div>
            {rows.map((r) => (
              <div key={r.label} className="grid grid-cols-[88px_1fr_1fr] gap-x-4 border-t border-border px-5 py-4">
                <span className="text-caption text-text-secondary">{r.label}</span>
                <span className="min-w-0 break-words">{r.mine}</span>
                <span className="min-w-0 break-words">{r.latest}</span>
              </div>
            ))}
          </div>
        )}
        <DialogFooter>
          <Button variant="secondary" onClick={dismissConflict}>
            다른 편집자 수정 남기기
          </Button>
          <Button
            onClick={() => {
              const retry = conflict?.retry;
              dismissConflict();
              retry?.();
            }}
          >
            내 수정 남기기
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
