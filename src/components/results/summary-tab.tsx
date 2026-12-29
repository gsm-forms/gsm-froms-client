"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { FormEditor } from "@/lib/editor";
import type { Question } from "@/lib/form-types";
import { formatDateTime, formatDateTimeWeek, formatDue } from "@/lib/format";
import { errorMessage } from "@/lib/publishing";
import { useResultSummary, useSubmissions, type Submissions } from "@/lib/results";
import { cn } from "@/lib/utils";
import { QuestionChart } from "./question-chart";
import { useSendReminder } from "./submissions-tab";

import { card } from "./question-chart";
const stat = "text-[28px] leading-9 font-bold tracking-[-0.02em]";

/** 피그마 V1 결과 · 요약 */
/** viewer: 조회자 보기. 알림을 보낼 수 없고, 글 답변은 가린다 (피그마 V5) */
export function SummaryTab({ editor, formId, onShowSubmissions, viewer = false }: { editor: FormEditor; formId: number; onShowSubmissions: () => void; viewer?: boolean }) {
  const { data, error, isPending, dataUpdatedAt } = useResultSummary(formId);
  // 명단이 없는 폼(예: 링크 공개)은 제출 현황이 없다. 없으면 응답 수만 보여 준다
  const submissions = useSubmissions(formId).data;
  if (isPending) return <p className="py-16 text-center text-body-small text-muted">불러오는 중…</p>;
  if (error || !data) return <p className="py-16 text-center text-body-small text-error">{errorMessage(error)}</p>;

  const status = editor.form?.status;
  const voteOpen = !!editor.form?.settings.voteMode && status !== "CLOSED" && status !== "ARCHIVED";
  const byId = new Map(data.questions.map((q) => [q.questionId, q]));
  const questions = editor.sections.flatMap((s) => editor.questionsOf(s.id));

  return (
    <div className="flex flex-col gap-6">
      {dataUpdatedAt > 0 && <p className="text-right text-body-small text-muted">{formatDateTime(new Date(dataUpdatedAt).toISOString())} 기준</p>}
      <Overview
        formId={formId}
        responseCount={data.responseCount}
        todayCount={data.todayCount}
        targetCount={submissions?.targetCount ?? data.targetCount}
        submissions={submissions}
        viewer={viewer}
        closeAt={editor.form?.settings.closeAt ?? null}
      />
      {submissions && submissions.notSubmitted.length > 0 && <ClassBreakdown submissions={submissions} onShowSubmissions={viewer ? undefined : onShowSubmissions} />}
      {data.responseCount === 0 ? (
        <p className={cn(card, "text-center text-body-small text-muted")}>아직 응답이 없어요</p>
      ) : (
        <>
          <h2 className="pt-6 text-h3">질문별 결과</h2>
          {questions.map((q) => (
            <QuestionChart key={q.id} question={q} summary={byId.get(q.id)} viewer={viewer} voteOpen={voteOpen} />
          ))}
        </>
      )}
    </div>
  );
}

function Overview({
  formId,
  responseCount,
  todayCount,
  targetCount,
  submissions,
  closeAt,
  viewer,
}: {
  formId: number;
  responseCount: number;
  todayCount?: number;
  targetCount: number | null;
  submissions: Submissions | undefined;
  closeAt: string | null;
  viewer: boolean;
}) {
  const reminder = useSendReminder(formId);
  const [now] = useState(() => Date.now());
  const percent = targetCount ? Math.min(100, Math.round((responseCount / targetCount) * 100)) : 0;
  // 남은 날은 달력 날짜로 센다 (내일 마감이면 1일). 하루가 안 남았으면 시간으로 보여 준다
  const remainingMs = closeAt ? new Date(closeAt).getTime() - now : null;
  const day = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = closeAt ? Math.round((day(new Date(closeAt).getTime()) - day(now)) / 86_400_000) : 0;
  const remaining =
    remainingMs === null || remainingMs <= 0
      ? null
      : remainingMs < 86_400_000
        ? { value: Math.max(1, Math.ceil(remainingMs / 3_600_000)), unit: "시간" }
        : { value: days, unit: "일" };
  // 오늘이나 내일 마감이면 빨갛게
  const urgent = remaining !== null && days <= 1;

  const column = "flex min-w-0 flex-1 flex-col items-start gap-2";
  const divider = <div className="w-px self-stretch bg-border max-sm:h-px max-sm:w-full" aria-hidden />;

  return (
    <section className={cn(card, "flex max-sm:flex-col max-sm:gap-5")}>
      <div className={cn(column, "pr-8 max-sm:pr-0")}>
        <p className="text-body-small text-text-secondary">응답</p>
        <p className="flex items-baseline gap-1">
          <span className={stat}>{responseCount}</span>
          <span className="text-body font-semibold">{targetCount ? `/ ${targetCount}명` : "명"}</span>
        </p>
        {targetCount ? (
          <div className="h-1.5 w-full rounded-full bg-neutral-bg" role="progressbar" aria-label="응답률" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-text" style={{ width: `${percent}%` }} />
          </div>
        ) : null}
        {todayCount !== undefined && <p className="text-body-small text-text-secondary">오늘 {todayCount}명이 새로 냈어요</p>}
      </div>
      {submissions && (
        <>
          {divider}
          <div className={cn(column, "px-8 max-sm:px-0")}>
            <p className="text-body-small text-text-secondary">미제출</p>
            <p className="flex items-baseline gap-1">
              <span className={stat}>{submissions.notSubmittedCount}</span>
              <span className="text-body font-semibold">명</span>
            </p>
            <p className="text-body-small text-text-secondary">
              {viewer ? "알림은 편집자만 보낼 수 있어요" : `Discord로 ${submissions.notification.sendable}명에게 보낼 수 있어요`}
            </p>
            {!viewer && submissions.notification.sendable > 0 && (
              <Button size="sm" disabled={reminder.pending} onClick={() => reminder.run(submissions.notification.sendable)}>
                {reminder.pending ? "보내는 중…" : "미제출 DM 보내기"}
              </Button>
            )}
          </div>
        </>
      )}
      {divider}
      <div className={cn(column, "pl-8 max-sm:pl-0")}>
        <p className="text-body-small text-text-secondary">마감까지</p>
        {remaining ? (
          <p className={cn("flex items-baseline gap-1", urgent && "text-error")}>
            <span className={stat}>{remaining.value}</span>
            <span className="text-body font-semibold">{remaining.unit}</span>
          </p>
        ) : (
          <p className={stat}>{closeAt ? "마감" : "—"}</p>
        )}
        <p className="text-body-small text-text-secondary">{!closeAt ? "마감 일정이 없어요" : urgent ? `${formatDue(closeAt, now)} 마감` : formatDateTimeWeek(closeAt)}</p>
      </div>
    </section>
  );
}

/** 반별 미제출. 서버가 반별 인원을 주면 "미제출 / 대상"으로, 옛 서버면 미제출 수만 비교한다 */
function ClassBreakdown({ submissions, onShowSubmissions }: { submissions: Submissions; onShowSubmissions?: () => void }) {
  const counts = new Map<string, { label: string; count: number; target?: number }>();
  for (const c of submissions.classes) {
    if (c.submittedCount !== null && c.targetCount > c.submittedCount) {
      counts.set(`${c.grade}-${c.classNum}`, { label: `${c.grade}학년 ${c.classNum}반`, count: c.targetCount - c.submittedCount, target: c.targetCount });
    }
  }
  if (submissions.classes.length === 0) {
    for (const s of submissions.notSubmitted) {
      const key = `${s.grade}-${s.classNum}`;
      const entry = counts.get(key) ?? { label: `${s.grade}학년 ${s.classNum}반`, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }
  const rows = [...counts.values()].sort((a, b) => b.count - a.count);
  const max = rows[0]?.count ?? 1;

  return (
    <section className={cn(card, "flex flex-col gap-4")}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-body font-semibold">반별 미제출</h2>
          <p className="text-body-small text-text-secondary">미제출이 많은 반부터 보여요</p>
        </div>
        {onShowSubmissions && (
          <Button variant="ghost" size="sm" onClick={onShowSubmissions}>
            제출 현황 보기
          </Button>
        )}
      </div>
      <ul className="flex flex-col gap-4">
        {rows.map((r, i) => (
          <li key={r.label} className="flex items-center gap-4">
            <span className="w-40 shrink-0 text-[14px] leading-5 font-medium max-sm:w-20">{r.label}</span>
            <span className="h-2 flex-1 rounded-full bg-neutral-bg">
              <span className={cn("block h-full rounded-full", i === 0 ? "bg-text" : "bg-border-input")} style={{ width: `${(r.count / (r.target ?? max)) * 100}%` }} />
            </span>
            <span className={cn("w-24 shrink-0 text-right text-[14px] leading-5", i === 0 ? "font-semibold" : "font-medium text-muted")}>{r.target ? `${r.count}명 / ${r.target}명` : `${r.count}명`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
