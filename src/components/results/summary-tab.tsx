"use client";

import type { FormEditor } from "@/lib/editor";
import { QUESTION_TYPE_LABEL } from "@/lib/form-types";
import { errorMessage } from "@/lib/publishing";
import { useResultSummary } from "@/lib/results";

export function SummaryTab({ editor, formId }: { editor: FormEditor; formId: number }) {
  const { data, error, isPending } = useResultSummary(formId);
  if (isPending) return <p className="py-16 text-center text-body-small text-muted">불러오는 중…</p>;
  if (error || !data) return <p className="py-16 text-center text-body-small text-error">{errorMessage(error)}</p>;
  if (data.responseCount === 0) return <p className="py-16 text-center text-body-small text-muted">아직 응답이 없어요</p>;

  const byId = new Map(data.questions.map((q) => [q.questionId, q]));
  const questions = editor.sections.flatMap((s) => editor.questionsOf(s.id));

  return (
    <div className="space-y-4">
      {questions.map((q, i) => {
        const sum = byId.get(q.id);
        const total = sum?.choices?.reduce((n, c) => n + c.count, 0) ?? 0;
        return (
          <section key={q.id} className="rounded-lg border border-border bg-surface p-8">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-body font-semibold">
                <span className="mr-2 text-muted">{i + 1}</span>
                {q.title}
              </h2>
              <span className="shrink-0 text-caption text-muted">
                {QUESTION_TYPE_LABEL[q.type]} · {sum?.answered ?? 0}명 응답
              </span>
            </div>
            {sum?.average !== undefined && (
              <p className="mt-4 text-body-small text-text-secondary">
                평균 <span className="text-h3 font-semibold text-text">{sum.average.toFixed(1)}</span>
              </p>
            )}
            {sum?.choices && (
              <ul className="mt-5 space-y-3">
                {sum.choices.map((c) => {
                  const percent = total ? Math.round((c.count / total) * 100) : 0;
                  return (
                    <li key={c.id}>
                      <div className="flex justify-between text-body-small">
                        <span>{c.label}</span>
                        <span className="text-text-secondary">
                          {c.count}명 · {percent}%
                        </span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-disabled">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {sum?.texts && (
              <ul className="mt-5 max-h-64 space-y-2 overflow-y-auto">
                {sum.texts.map((t, k) => (
                  <li key={k} className="rounded-md bg-canvas px-4 py-3 text-body-small whitespace-pre-wrap">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            {!sum && <p className="mt-4 text-body-small text-muted">집계가 없어요</p>}
          </section>
        );
      })}
    </div>
  );
}
