"use client";

import { Lock } from "lucide-react";
import { useState } from "react";
import type { Question } from "@/lib/form-types";
import type { Choice, QuestionSummary } from "@/lib/results";
import { BarList, ColumnChart, PIE_MAX, PieChart, StackedBars, type Column, type StackRow } from "./charts";

export const card = "rounded-2xl border border-border bg-surface px-5 sm:px-10 py-8";
const TEXT_PREVIEW = 4;
/** 숫자 질문의 값이 이보다 많으면 구간으로 묶는다 */
const MAX_COLUMNS = 10;
const BINS = 6;
/** 서버가 값마다 세어 주는 유형. 5명 미만이 고른 값은 통째로 빠져서 온다 */
const VALUE_TYPES = new Set(["SCALE", "NUMBER", "DATE", "TIME"]);

/** 받침에 따라 "이/가" */
function subject(word: string): string {
  const last = word.replace(/[^0-9A-Za-z가-힣]+$/, "").slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  const batchim = code >= 0 && code <= 11171 ? code % 28 > 0 : /[013678lmnr]/i.test(last);
  return `${word}${batchim ? "이" : "가"}`;
}

/** 혼자서 가장 많은 답. 같은 수가 여럿이면 없다 */
function leader(choices: Choice[]): Choice | undefined {
  const top = Math.max(0, ...choices.map((c) => c.count ?? 0));
  const first = choices.filter((c) => c.count === top);
  return top > 0 && first.length === 1 ? first[0] : undefined;
}

/** 척도: 고른 사람이 없는 점수도 칸을 만든다. 합이 응답 수보다 적으면 빠진 점수는 숨겨진 것일 수 있다 */
function scaleColumns(q: Question, choices: Choice[], answered: number): Column[] {
  const v = q.validation ?? {};
  const byValue = new Map(choices.map((c) => [Number(c.id), c.count]));
  const min = typeof v.min === "number" ? v.min : Math.min(...byValue.keys());
  const max = typeof v.max === "number" ? v.max : Math.max(...byValue.keys());
  const complete = choices.reduce((n, c) => n + (c.count ?? 0), 0) >= answered;
  return Array.from({ length: max - min + 1 }, (_, i) => {
    const value = min + i;
    const name = value === min ? v.minLabel : value === max ? v.maxLabel : undefined;
    return { id: String(value), label: String(value), caption: name ? String(name) : undefined, count: byValue.get(value) ?? (complete ? 0 : null) };
  });
}

/** 숫자: 값이 적으면 값마다, 많으면 같은 너비의 구간으로 묶는다 */
function numberColumns(choices: Choice[], answered: number): Column[] {
  if (choices.length <= MAX_COLUMNS) return choices.map((c) => ({ id: c.id, label: c.label, count: c.count }));
  const values = choices.map((c) => Number(c.id));
  const min = Math.min(...values);
  const whole = values.every(Number.isInteger);
  const span = Math.max(...values) - min;
  const width = whole ? Math.ceil((span + 1) / BINS) : span / BINS;
  const text = (n: number) => String(Number(n.toFixed(1)));
  const complete = choices.reduce((n, c) => n + (c.count ?? 0), 0) >= answered;
  return Array.from({ length: BINS }, (_, i) => {
    const from = min + i * width;
    const to = whole ? from + width - 1 : from + width;
    const inBin = choices.filter((c) => Math.min(BINS - 1, Math.floor((Number(c.id) - min) / width)) === i);
    return { id: String(i), label: `${text(from)}~${text(to)}`, count: inBin.reduce((n, c) => n + (c.count ?? 0), 0) || (complete ? 0 : null) };
  });
}

function gridRows(choices: Choice[]): StackRow[] {
  const rows = new Map<string, StackRow>();
  for (const c of choices) {
    if (!c.row || !c.option) continue;
    const row = rows.get(c.row.id) ?? { id: c.row.id, label: c.row.label, segments: [] };
    row.segments.push({ id: c.option.id, label: c.option.label, count: c.count });
    rows.set(c.row.id, row);
  }
  return [...rows.values()];
}

/** 질문 유형에 맞는 그래프 (피그마 V1 댓글의 규칙) */
function Chart({ question: q, choices, answered }: { question: Question; choices: Choice[]; answered: number }) {
  const percentOf = (count: number | null) => (count === null || !answered ? null : Math.round((count / answered) * 100));
  const top = Math.max(0, ...choices.map((c) => c.count ?? 0));
  const bars = () => (
    <BarList
      bars={choices.map((c) => {
        const percent = percentOf(c.count);
        return { id: c.id, label: c.label, percent, text: percent === null ? "5명 미만" : `${percent}%`, top: top > 0 && c.count === top };
      })}
    />
  );

  switch (q.type) {
    case "SINGLE_CHOICE":
    case "DROPDOWN":
    case "DATE":
    case "TIME": {
      // 숨긴 값이 있으면 원이 다 채워지지 않아 비율이 달라 보이므로 막대로 보여 준다
      const whole = choices.every((c) => c.count !== null) && choices.reduce((n, c) => n + (c.count ?? 0), 0) >= answered;
      return whole && choices.length <= PIE_MAX ? <PieChart slices={choices.map((c) => ({ id: c.id, label: c.label, count: c.count ?? 0 }))} /> : bars();
    }
    case "RANKING": {
      const ranked = [...choices].sort((a, b) => (a.averageRank ?? Infinity) - (b.averageRank ?? Infinity));
      return (
        <BarList
          bars={ranked.map((c, i) => {
            const rank = c.averageRank;
            // 순위가 앞설수록 긴 막대
            const percent = rank ? ((choices.length + 1 - rank) / choices.length) * 100 : null;
            return { id: c.id, label: c.label, percent, text: rank ? `평균 ${rank.toFixed(1)}위` : "5명 미만", top: i === 0 && !!rank };
          })}
        />
      );
    }
    case "SCALE":
      return <ColumnChart columns={scaleColumns(q, choices, answered)} total={answered} />;
    case "NUMBER":
      return <ColumnChart columns={numberColumns(choices, answered)} total={answered} />;
    case "GRID":
      return <StackedBars rows={gridRows(choices)} total={answered} />;
    default:
      return bars();
  }
}

/** "137명 중 공연이 47%로 가장 많아요". 앞선 답이 없으면 응답 수만 */
function Subtitle({ question: q, summary: sum }: { question: Question; summary: QuestionSummary | undefined }) {
  const answered = sum?.answered ?? 0;
  const choices = sum?.choices ?? [];
  const best = q.type === "GRID" || q.type === "RANKING" || !answered ? undefined : leader(choices);
  if (sum?.hidden) return answered ? <>응답 {answered}명</> : null;
  if (!best?.count) return <>{answered}명 응답</>;
  return (
    <>
      <span className="text-muted">{answered}명 중 </span>
      <span className="font-medium text-text">
        {subject(q.type === "SCALE" ? `${best.label}점` : best.label)} {Math.round((best.count / answered) * 100)}%로 가장 많아요
      </span>
    </>
  );
}

export function QuestionChart({ question: q, summary: sum, viewer, voteOpen }: { question: Question; summary: QuestionSummary | undefined; viewer: boolean; voteOpen: boolean }) {
  const [allTexts, setAllTexts] = useState(false);
  const answered = sum?.answered ?? 0;
  const locked = viewer && (q.type === "SHORT_TEXT" || q.type === "LONG_TEXT");
  const texts = locked ? [] : (sum?.texts ?? []);
  const choices = sum?.choices ?? [];
  const hiddenValues = VALUE_TYPES.has(q.type) && !sum?.hidden && choices.reduce((n, c) => n + (c.count ?? 0), 0) < answered;
  const noAverage = q.type === "SCALE" || q.type === "NUMBER";

  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div className="flex items-start gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="text-body font-semibold">{q.title}</h3>
          <p className="text-body-small text-text-secondary">
            <Subtitle question={q} summary={sum} />
          </p>
        </div>
        {sum?.average !== undefined && (
          <p className="flex shrink-0 flex-col items-end gap-0.5">
            <span className="text-caption text-muted">평균</span>
            <span className="text-h3">
              {sum.average.toFixed(1)}
              {q.type === "SCALE" && "점"}
            </span>
          </p>
        )}
      </div>

      {choices.length > 0 && <Chart question={q} choices={choices} answered={answered} />}
      {hiddenValues && <p className="text-caption text-muted">5명 미만이 고른 값은 숨겼어요.{noAverage && " 그래서 평균은 내지 않아요."}</p>}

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
            <button type="button" className="-mt-1 h-10 self-start pr-4 text-[14px] leading-5 font-bold hover:text-brand" onClick={() => setAllTexts((v) => !v)}>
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

      {!choices.length && !texts.length && !locked && !hiddenValues && (
        <p className="text-body-small text-text-secondary">
          {!sum?.hidden ? "보여 줄 집계가 없어요." : voteOpen ? "투표 결과는 마감한 뒤에 볼 수 있어요." : answered > 0 && answered < 5 ? "응답이 5명 미만이라 숨겼어요." : "응답이 5명 미만이거나 볼 수 없는 질문이라 숨겼어요."}
        </p>
      )}
    </section>
  );
}
