"use client";

import { Lock } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { FormEditor } from "@/lib/editor";
import type { Question } from "@/lib/form-types";
import { formatDateTime, formatDateTimeWeek } from "@/lib/format";
import { errorMessage } from "@/lib/publishing";
import { useResultSummary, useSubmissions, type QuestionSummary, type SummaryFilter, type Submissions } from "@/lib/results";
import { cn } from "@/lib/utils";
import { useSendReminder } from "./submissions-tab";

const card = "rounded-2xl border border-border bg-surface px-5 sm:px-10 py-8";
const stat = "text-[28px] leading-9 font-bold tracking-[-0.02em]";
const TEXT_PREVIEW = 4;
const GRADES = [1, 2, 3];
const CLASSES = [1, 2, 3, 4];
/** 피그마 GSM/Field 선택칸을 도구 막대 높이(40)로 줄인 것: 글자 16, 좌우 16 */
const field = "w-auto px-4 text-body font-normal";
/** 글 답변이나 척도처럼 내용이 긴 카드는 제목을 h3로, 선택형은 16으로 (피그마 V1) */
const LARGE_TITLE = new Set(["SCALE", "SHORT_TEXT", "LONG_TEXT"]);

/** 피그마 V1 결과 · 요약 */
/** viewer: 조회자 보기. 알림을 보낼 수 없고, 글 답변은 가린다 (피그마 V5) */
export function SummaryTab({ editor, formId, onShowSubmissions, viewer = false }: { editor: FormEditor; formId: number; onShowSubmissions: () => void; viewer?: boolean }) {
  const [filter, setFilter] = useState<SummaryFilter>({});
  const { data, error, isPending, dataUpdatedAt } = useResultSummary(formId, filter);
  // 명단이 없는 폼(예: 링크 공개)은 제출 현황이 없다. 없으면 응답 수만 보여 준다
  const submissions = useSubmissions(formId).data;
  if (isPending) return <p className="py-16 text-center text-body-small text-muted">불러오는 중…</p>;
  if (error || !data) return <p className="py-16 text-center text-body-small text-error">{errorMessage(error)}</p>;

  const byId = new Map(data.questions.map((q) => [q.questionId, q]));
  const questions = editor.sections.flatMap((s) => editor.questionsOf(s.id));

  const filtered = filter.grade !== undefined || filter.classNum !== undefined;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-2">
          <Select
            size="sm"
            aria-label="학년"
            className={cn(field, "w-[122px]")}
            value={String(filter.grade ?? "all")}
            onValueChange={(v) => setFilter((f) => ({ ...f, grade: v === "all" ? undefined : Number(v) }))}
            options={[{ value: "all", label: "학년 전체" }, ...GRADES.map((g) => ({ value: String(g), label: `${g}학년` }))]}
          />
          <Select
            size="sm"
            aria-label="반"
            className={cn(field, "w-[108px]")}
            value={String(filter.classNum ?? "all")}
            onValueChange={(v) => setFilter((f) => ({ ...f, classNum: v === "all" ? undefined : Number(v) }))}
            options={[{ value: "all", label: "반 전체" }, ...CLASSES.map((c) => ({ value: String(c), label: `${c}반` }))]}
          />
        </div>
        {dataUpdatedAt > 0 && <p className="text-body-small text-muted">{formatDateTime(new Date(dataUpdatedAt).toISOString())} 기준</p>}
      </div>
      <Overview
        formId={formId}
        responseCount={data.responseCount}
        todayCount={data.todayCount}
        targetCount={filtered ? data.targetCount : (submissions?.targetCount ?? data.targetCount)}
        submissions={filtered ? undefined : submissions}
        viewer={viewer}
        closeAt={editor.form?.settings.closeAt ?? null}
      />
      {!filtered && submissions && submissions.notSubmitted.length > 0 && <ClassBreakdown submissions={submissions} onShowSubmissions={viewer ? undefined : onShowSubmissions} />}
      {data.responseCount === 0 ? (
        <p className={cn(card, "text-center text-body-small text-muted")}>아직 응답이 없어요</p>
      ) : (
        questions.map((q) => <QuestionChart key={q.id} question={q} summary={byId.get(q.id)} viewer={viewer} />)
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
  // 남은 날은 올림으로 센다. 하루가 안 남았으면 시간으로 보여 준다
  const remainingMs = closeAt ? new Date(closeAt).getTime() - now : null;
  const remaining =
    remainingMs === null || remainingMs <= 0
      ? null
      : remainingMs < 86_400_000
        ? { value: Math.max(1, Math.ceil(remainingMs / 3_600_000)), unit: "시간" }
        : { value: Math.ceil(remainingMs / 86_400_000), unit: "일" };

  const column = "flex min-w-0 flex-1 flex-col items-start gap-2";
  const divider = <div className="w-px self-stretch bg-border" aria-hidden />;

  return (
    <section className={cn(card, "flex")}>
      <div className={cn(column, "pr-8")}>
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
          <div className={cn(column, "px-8")}>
            <p className="text-body-small text-text-secondary">미제출</p>
            <p className="flex items-baseline gap-1">
              <span className={stat}>{submissions.notSubmitted.length}</span>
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
      <div className={cn(column, "pl-8")}>
        <p className="text-body-small text-text-secondary">마감까지</p>
        {remaining ? (
          <p className="flex items-baseline gap-1">
            <span className={stat}>{remaining.value}</span>
            <span className="text-body font-semibold">{remaining.unit}</span>
          </p>
        ) : (
          <p className={stat}>{closeAt ? "마감" : "—"}</p>
        )}
        <p className="text-body-small text-text-secondary">{closeAt ? formatDateTimeWeek(closeAt) : "마감 일정이 없어요"}</p>
      </div>
    </section>
  );
}

/** 반별 미제출. 반 전체 인원은 API에 없어서 미제출 수만 막대로 비교한다 */
function ClassBreakdown({ submissions, onShowSubmissions }: { submissions: Submissions; onShowSubmissions?: () => void }) {
  const counts = new Map<string, { label: string; count: number }>();
  for (const s of submissions.notSubmitted) {
    const key = `${s.grade}-${s.classNum}`;
    const entry = counts.get(key) ?? { label: `${s.grade}학년 ${s.classNum}반`, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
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
      <ul className="flex flex-col gap-2">
        {rows.map((r, i) => (
          <li key={r.label} className="flex items-center gap-4">
            <span className="w-24 shrink-0 text-[14px] leading-5 font-medium">{r.label}</span>
            <span className="h-2 flex-1 rounded-full bg-neutral-bg">
              <span className={cn("block h-full rounded-full", i === 0 ? "bg-text" : "bg-border-strong")} style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <span className="w-24 shrink-0 text-right text-body-small text-text-secondary">{r.count}명</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 피그마 GSM/Result chart: 선택지별 막대. 가장 많은 답만 진하게 칠한다 */
function QuestionChart({ question: q, summary: sum, viewer }: { question: Question; summary: QuestionSummary | undefined; viewer: boolean }) {
  const [allTexts, setAllTexts] = useState(false);
  const answered = sum?.answered ?? 0;
  const meta = [`${answered}명 응답`, sum?.average !== undefined ? `평균 ${sum.average.toFixed(1)}점` : null].filter(Boolean).join(", ");
  const total = sum?.choices?.reduce((n, c) => n + c.count, 0) ?? 0;
  const top = Math.max(0, ...(sum?.choices?.map((c) => c.count) ?? []));
  const hasData = !!(sum?.choices?.length || sum?.texts?.length || sum?.average !== undefined);
  const locked = viewer && (q.type === "SHORT_TEXT" || q.type === "LONG_TEXT");
  const texts = locked ? [] : (sum?.texts ?? []);

  return (
    <section className={cn(card, "flex flex-col gap-4")}>
      <div className="flex flex-col gap-1">
        <h2 className={LARGE_TITLE.has(q.type) ? "text-h3" : "text-body font-semibold"}>{q.title}</h2>
        <p className="text-body-small text-text-secondary">{meta}</p>
      </div>

      {sum?.choices && sum.choices.length > 0 && (
        <ul className="flex flex-col gap-4">
          {sum.choices.map((c) => {
            const percent = total ? Math.round((c.count / total) * 100) : 0;
            return (
              <li key={c.id} className="flex flex-col gap-2">
                <div className="flex items-center gap-4">
                  <span className="min-w-0 flex-1 text-body-small">{c.label}</span>
                  <span className="shrink-0 text-caption text-text-secondary">{percent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-neutral-bg">
                  <div className={cn("h-full", c.count === top && top > 0 ? "bg-text" : "bg-border-strong")} style={{ width: `${percent}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {texts.length > 0 && (
        <>
          <ul className="mt-1">
            {(allTexts ? texts : texts.slice(0, TEXT_PREVIEW)).map((t, k) => (
              <li key={k} className="border-b border-border py-3 text-body whitespace-pre-wrap">
                {t}
              </li>
            ))}
          </ul>
          {texts.length > TEXT_PREVIEW && (
            <button type="button" className="-mt-1 h-10 self-start pr-4 text-[14px] leading-5 font-medium hover:text-brand" onClick={() => setAllTexts((v) => !v)}>
              {allTexts ? "접기" : `답변 ${texts.length}개 모두 보기`}
            </button>
          )}
        </>
      )}

      {locked && (
        <p className="flex items-center gap-2 rounded-md bg-canvas px-4 py-4 text-body-small text-text-secondary">
          <Lock className="size-4 shrink-0" aria-hidden /> 글 답변은 결과 관리자만 볼 수 있어요.
        </p>
      )}

      {!hasData && !locked && (
        <div className="grid h-28 place-items-center rounded-md bg-canvas text-body-small text-text-secondary">
          {answered > 0 && answered < 5 ? "응답이 5명 미만이라 숨겼어요." : "보여 줄 집계가 없어요."}
        </div>
      )}
    </section>
  );
}
