"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatAnswer } from "@/lib/answers";
import type { FormEditor } from "@/lib/editor";
import { formatDateTime } from "@/lib/format";
import { errorMessage } from "@/lib/publishing";
import { useResponses, type ResponseRow } from "@/lib/results";

const SIZE = 20;

export function ResponsesTab({ editor, formId }: { editor: FormEditor; formId: number }) {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<ResponseRow | null>(null);
  const { data, error, isPending } = useResponses(formId, page, SIZE);
  const questions = editor.sections.flatMap((s) => editor.questionsOf(s.id));

  if (isPending) return <p className="py-16 text-center text-body-small text-muted">불러오는 중…</p>;
  if (error || !data) return <p className="py-16 text-center text-body-small text-error">{errorMessage(error)}</p>;
  if (data.meta.totalCount === 0) return <p className="py-16 text-center text-body-small text-muted">아직 응답이 없어요</p>;
  const lastPage = Math.max(1, Math.ceil(data.meta.totalCount / SIZE));

  return (
    <div className="rounded-lg border border-border bg-surface p-8">
      <table className="w-full text-body-small">
        <thead>
          <tr className="text-left text-caption text-muted">
            <th className="pb-3 font-normal">제출 시각</th>
            <th className="pb-3 font-normal">응답자</th>
            <th className="pb-3 text-right font-normal" />
          </tr>
        </thead>
        <tbody>
          {data.items.map((row) => (
            <tr key={row.id} className="border-t border-border">
              <td className="py-3">{formatDateTime(row.submittedAt)}</td>
              <td className="py-3">{row.respondent ? `${row.respondent.name} (${row.respondent.studentNumber})` : "익명"}</td>
              <td className="py-3 text-right">
                <Button size="sm" variant="secondary" onClick={() => setOpen(row)}>
                  보기
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-6 flex items-center justify-between text-body-small">
        <span className="text-muted">총 {data.meta.totalCount}건</span>
        <div className="flex items-center gap-3">
          <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            이전
          </Button>
          <span>
            {page} / {lastPage}
          </span>
          <Button size="sm" variant="secondary" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
            다음
          </Button>
        </div>
      </div>

      <Dialog open={!!open} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="max-h-[85dvh] max-w-[640px] overflow-y-auto">
          {open && (
            <>
              <DialogTitle>{open.respondent ? `${open.respondent.name}님의 응답` : "익명 응답"}</DialogTitle>
              <DialogDescription>{formatDateTime(open.submittedAt)} 제출</DialogDescription>
              <dl className="mt-6 space-y-5">
                {questions.map((q) => (
                  <div key={q.id}>
                    <dt className="text-body-small font-semibold">{q.title}</dt>
                    <dd className="mt-1 whitespace-pre-wrap text-body-small text-text-secondary">{formatAnswer(q, open.answers[q.id])}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
