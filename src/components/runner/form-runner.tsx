"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  collectAnswers,
  nextSectionIndex,
  validateSection,
  visibleQuestions,
  type AnswerValue,
  type Answers,
} from "@/lib/answers";
import type { LogicRule, Question, Section } from "@/lib/form-types";
import { QuestionField } from "./question-field";

export type RunnerForm = {
  title: string;
  description: string | null;
  sections: Section[];
  questions: Question[];
  logic: LogicRule[];
};

type Props = {
  form: RunnerForm;
  mode: "respond" | "preview";
  /** 제출. 실패하면 던진다 (오류 문구는 submitError로 보여 준다) */
  onSubmit?: (answers: Record<string, AnswerValue>) => Promise<void>;
  submitError?: string | null;
  /** 상단 바 오른쪽에 둘 것 (예: 미리보기 안내) */
  topRight?: ReactNode;
  /** 제출 뒤 화면에 보일 안내 */
  doneNote?: string;
};

export function FormRunner({ form, mode, onSubmit, submitError, topRight, doneNote }: Props) {
  const sections = useMemo(() => [...form.sections].sort((a, b) => a.order - b.order), [form.sections]);
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const section = sections[index];
  const sectionQuestions = (s: Section) =>
    form.questions.filter((q) => q.sectionId === s.id).sort((a, b) => a.order - b.order);
  const shown = section ? visibleQuestions(sectionQuestions(section), form.logic, answers) : [];
  const next = section ? nextSectionIndex(sections, index, shown, form.logic, answers) : 0;
  const isLast = next >= sections.length;

  const setAnswer = (q: Question, value: AnswerValue | undefined) => {
    setAnswers((a) => ({ ...a, [q.id]: value }));
    setErrors((e) => {
      if (!(q.id in e)) return e;
      const rest = { ...e };
      delete rest[q.id];
      return rest;
    });
  };

  const go = async () => {
    const found = validateSection(shown, answers);
    setErrors(found);
    const first = shown.find((q) => found[q.id]);
    if (first) {
      document.getElementById(`q-${first.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!isLast) {
      setHistory((h) => [...h, index]);
      setIndex(next);
      window.scrollTo({ top: 0 });
      return;
    }
    // 지나온 섹션들의 보이는 질문만 보낸다
    const visited = [...history, index].map((i) => sections[i]);
    const visible = visited.flatMap((s) => visibleQuestions(sectionQuestions(s), form.logic, answers));
    setSubmitting(true);
    try {
      await onSubmit?.(collectAnswers(visible, answers));
      setDone(true);
      window.scrollTo({ top: 0 });
    } catch {
      // 오류 문구는 부모가 submitError로 내려 준다
    } finally {
      setSubmitting(false);
    }
  };

  const back = () => {
    setErrors({});
    setIndex(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    window.scrollTo({ top: 0 });
  };

  const restart = () => {
    setAnswers({});
    setErrors({});
    setHistory([]);
    setIndex(0);
    setDone(false);
  };

  return (
    <div className="min-h-dvh bg-canvas pb-28">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[1080px] items-center gap-4 px-6">
          <span className="text-wordmark font-bold">GSM Forms</span>
          <span className="h-5 w-px bg-border" />
          <span className="min-w-0 flex-1 truncate text-body-small">{form.title}</span>
          {topRight}
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-[720px] px-4">
        {done ? (
          <div className="rounded-lg border border-border bg-surface px-8 py-16 text-center">
            <CheckCircle2 className="mx-auto size-12 text-success" />
            <h1 className="mt-4 text-h1">{mode === "preview" ? "여기까지가 응답자가 보는 화면이에요" : "응답이 제출됐어요"}</h1>
            <p className="mt-2 text-body-small text-text-secondary">
              {mode === "preview" ? "미리보기라서 아무것도 제출되지 않았어요" : doneNote}
            </p>
            <div className="mt-8 flex justify-center gap-3">
              {mode === "preview" ? (
                <Button variant="secondary" onClick={restart}>
                  처음부터 다시 보기
                </Button>
              ) : (
                <Button asChild variant="secondary">
                  <Link href="/">홈으로</Link>
                </Button>
              )}
            </div>
          </div>
        ) : !section ? (
          <p className="py-20 text-center text-body-small text-muted">이 폼에는 아직 질문이 없어요</p>
        ) : (
          <div className="rounded-lg border border-border bg-surface px-10 py-10">
            {index === 0 && (
              <div className="mb-8">
                <h1 className="text-h1 font-bold">{form.title}</h1>
                {form.description && <p className="mt-2 whitespace-pre-wrap text-body-small text-text-secondary">{form.description}</p>}
              </div>
            )}
            <p className="text-caption text-muted">
              섹션 {index + 1} / {sections.length}
            </p>
            <h2 className="mt-1 text-h2 font-semibold">{section.title}</h2>
            {section.description && <p className="mt-2 text-body-small text-text-secondary">{section.description}</p>}
            <hr className="mt-6 border-border" />
            <div className="divide-y divide-border">
              {shown.map((q, i) => (
                <QuestionField key={q.id} question={q} number={i + 1} value={answers[q.id]} error={errors[q.id]} onChange={(v) => setAnswer(q, v)} />
              ))}
            </div>
            {submitError && (
              <p role="alert" className="mt-4 rounded-md bg-error-bg px-4 py-3 text-body-small text-error">
                {submitError}
              </p>
            )}
          </div>
        )}
      </main>

      {!done && section && (
        <footer className="fixed inset-x-0 bottom-0 border-t border-border bg-surface">
          <div className="mx-auto flex h-20 max-w-[720px] items-center gap-6 px-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-caption font-medium">
                {index + 1}/{sections.length} {section.title}
              </p>
              <div className="mt-2 h-1 rounded-full bg-disabled">
                <div className="h-full rounded-full bg-brand" style={{ width: `${((index + 1) / sections.length) * 100}%` }} />
              </div>
            </div>
            <Button variant="secondary" disabled={history.length === 0 || submitting} onClick={back}>
              이전
            </Button>
            <Button disabled={submitting} onClick={go}>
              {isLast ? (submitting ? "제출 중…" : "제출") : "다음"}
            </Button>
          </div>
        </footer>
      )}
    </div>
  );
}
