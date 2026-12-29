"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatAnswer, isEmpty, reachedQuestionIds } from "@/lib/answers";
import { api } from "@/lib/api";
import type { LogicRule, Question, Section } from "@/lib/form-types";
import { formatDateTime } from "@/lib/format";
import { useResponseDetail, type ResponseRow } from "@/lib/results";
import { cn } from "@/lib/utils";

/** 피그마 GSM/Badge (점 없이 글자만) */
export const Badge = ({ children }: { children: string }) => <span className="flex h-7 items-center text-badge text-neutral">{children}</span>;

export const nameOf = (row: ResponseRow) => row.respondent?.name ?? "익명";
export const statusOf = (row: ResponseRow, application?: boolean) =>
  row.status === "CANCELED" ? "취소됨" : application ? "접수됨" : row.updatedAt ? "수정됨" : "제출";

/** 2412 → 2학년 4반 12번 */
const describeStudent = (n: number) => `${Math.floor(n / 1000)}학년 ${Math.floor(n / 100) % 10}반 ${n % 100}번`;

/** 올라온 파일 내려받기. 서버가 이름을 주지 않아 번호로 보인다 */
function FileLinks({ ids }: { ids: string[] }) {
  return (
    <span className="flex flex-col gap-1">
      {ids.map((id, i) => (
        <a key={id} href={`/api/v1/files/${id}`} download className="text-brand underline underline-offset-2">
          파일 {i + 1} 내려받기
        </a>
      ))}
    </span>
  );
}

const card = "flex flex-col rounded-2xl border border-border bg-surface px-5 py-8 sm:px-10";

/** 피그마 V4 개별 응답 상세 */
export function ResponseDetail({
  formId,
  row,
  questions,
  application,
  index,
  total,
  onBack,
  onPrev,
  onNext,
}: {
  formId: number;
  row: ResponseRow | undefined;
  /** 편집 중인 폼의 질문. 서버가 제출 당시 질문을 주지 않으면 이것으로 보여 준다 */
  questions: Question[];
  application?: boolean;
  index: number;
  total: number;
  onBack: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  // 제출 당시 질문과 변경 기록은 상세 조회에만 있다
  const detail = useResponseDetail(formId, row?.id).data;
  const canceled = row?.status === "CANCELED";
  const shown = detail?.questions ?? questions;
  const version = detail?.version;
  // 분기 규칙은 상세 조회에 없어 제출 당시 게시 버전에서 가져온다. 못 가져오면 건너뛴 질문을 구분하지 않는다
  const published = useQuery({
    queryKey: ["versions", formId, version],
    queryFn: () => api<{ sections: Section[]; questions: Question[]; logic: LogicRule[] }>(`/forms/${formId}/versions/${version}`),
    enabled: version != null,
    staleTime: Infinity,
    retry: false,
  }).data;
  const reached = published && row ? reachedQuestionIds(published.sections, published.questions, published.logic, row.answers) : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <Button variant="secondary" onClick={onBack}>
          <ArrowLeft className="size-4" />
          목록으로
        </Button>
        <span className="mr-2 ml-auto text-body-small text-text-secondary">
          {index + 1} / {total}
        </span>
        <Button variant="secondary" size="sm" disabled={!onPrev} onClick={onPrev}>
          이전 응답
        </Button>
        <Button variant="secondary" size="sm" disabled={!onNext} onClick={onNext}>
          다음 응답
        </Button>
      </div>

      {!row ? (
        <p className="py-16 text-center text-body-small text-muted">불러오는 중…</p>
      ) : (
        <div className="flex flex-col items-stretch gap-6 lg:flex-row lg:items-start">
          <section className={cn(card, "min-w-0 flex-1")}>
            <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
              <h2 className="text-h3">답변</h2>
              {version != null && <p className="text-caption text-muted">제출 당시 질문 기준 (버전 {version})</p>}
            </div>
            {canceled ? (
              <p className="py-5 text-body-small text-muted">취소한 응답은 답변이 남지 않아요.</p>
            ) : (
              <dl>
                {shown.map((q) => {
                  const value = row.answers[q.id];
                  return (
                    <div key={q.id} className="flex flex-col gap-1 border-b border-border py-5 last:border-b-0">
                      <dt className="text-caption text-text-secondary">{q.title}</dt>
                      <dd className={cn("text-body whitespace-pre-wrap", isEmpty(value) && "text-body-small text-muted")}>
                        {isEmpty(value) ? (reached && !reached.has(q.id) ? "분기로 건너뛰어 답하지 않았어요" : "응답하지 않음") : q.type === "FILE" ? <FileLinks ids={value as string[]} /> : formatAnswer(q, value)}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            )}
          </section>

          <aside className="flex w-full shrink-0 flex-col gap-6 lg:sticky lg:top-24 lg:w-[336px]">
            <div className={card}>
              <div className="flex items-center gap-3 border-b border-border pb-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral-bg text-caption text-text-secondary">
                  {nameOf(row).slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-h3">{nameOf(row)}</p>
                  {row.respondent && <p className="text-body-small text-text-secondary">{describeStudent(row.respondent.studentNumber)}</p>}
                </div>
              </div>
              <dl className="flex flex-col gap-3 pt-4 text-body-small">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">상태</dt>
                  <dd>
                    <Badge>{statusOf(row, application)}</Badge>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">처음 제출</dt>
                  <dd>{formatDateTime(row.submittedAt)}</dd>
                </div>
                {row.updatedAt && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">마지막 수정</dt>
                    <dd>{formatDateTime(row.updatedAt)}</dd>
                  </div>
                )}
                {version != null && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">질문 버전</dt>
                    <dd>버전 {version}</dd>
                  </div>
                )}
              </dl>
            </div>

            {!canceled && detail?.history && (
              <div className={card}>
                <h2 className="border-b border-border pb-3 text-h3">변경 기록</h2>
                <ul>
                  {[...detail.history].reverse().map((h, i) => (
                    <li key={i} className="flex flex-col gap-0.5 border-b border-border py-4">
                      <span className="text-caption text-muted">{formatDateTime(h.changedAt)}</span>
                      <span className="text-body-small">{h.changedQuestionIds.length}개 문항 수정</span>
                    </li>
                  ))}
                  <li className="flex flex-col gap-0.5 pt-4">
                    <span className="text-caption text-muted">{formatDateTime(row.submittedAt)}</span>
                    <span className="text-body-small">처음 제출</span>
                  </li>
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
