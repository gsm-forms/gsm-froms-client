"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { FormEditor } from "@/lib/editor";
import {
  usesOptions,
  type LogicAction,
  type LogicOperator,
  type LogicRule,
  type Question,
} from "@/lib/form-types";

const OPERATOR_LABEL: Record<LogicOperator, string> = {
  EQUALS: "와(과) 같다",
  NOT_EQUALS: "와(과) 다르다",
  CONTAINS: "을(를) 포함한다",
  GT: "보다 크다",
  GTE: "이상이다",
  LT: "보다 작다",
  LTE: "이하이다",
};

const NUMERIC = ["NUMBER", "SCALE"];

/** 질문 유형에 맞는 비교 방법 */
function operatorsFor(q: Question | undefined): LogicOperator[] {
  if (!q) return ["EQUALS"];
  if (NUMERIC.includes(q.type)) return ["EQUALS", "NOT_EQUALS", "GT", "GTE", "LT", "LTE"];
  if (q.type === "MULTI_CHOICE") return ["CONTAINS", "EQUALS", "NOT_EQUALS"];
  if (usesOptions(q.type) || q.type === "DROPDOWN") return ["EQUALS", "NOT_EQUALS"];
  return ["EQUALS", "NOT_EQUALS", "CONTAINS"];
}

const select = "h-10 min-w-0 rounded-md border border-border-input bg-surface px-2 text-body-small";

type Draft = Omit<LogicRule, "value" | "sourceQuestionId" | "targetId"> & {
  sourceQuestionId: number | "";
  targetId: number | "";
  value: string;
};

const toDraft = (r: LogicRule): Draft => ({ ...r, value: Array.isArray(r.value) ? r.value.join(",") : String(r.value) });

export function LogicDialog({ editor }: { editor: FormEditor }) {
  const form = editor.form!;
  const [open, setOpen] = useState(false);
  const [rules, setRules] = useState<Draft[]>([]);
  const [problem, setProblem] = useState<string | null>(null);

  // 섹션 순서 → 질문 순서로 펼친 목록
  const sections = editor.sections;
  const questions = sections.flatMap((s) => editor.questionsOf(s.id));
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const sectionIndex = (sectionId: number) => sections.findIndex((s) => s.id === sectionId);
  const label = (q: Question) => `섹션 ${sectionIndex(q.sectionId) + 1} · ${q.title}`;

  const update = (i: number, patch: Partial<Draft>) =>
    setRules((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const addRule = () =>
    setRules((all) => [
      ...all,
      { id: crypto.randomUUID(), sourceQuestionId: "", operator: "EQUALS", value: "", action: "SHOW", targetId: "", combine: "AND" },
    ]);

  const validate = (): LogicRule[] | string => {
    const out: LogicRule[] = [];
    for (const [i, r] of rules.entries()) {
      const n = `${i + 1}번 규칙`;
      if (r.sourceQuestionId === "" || r.targetId === "") return `${n}: 질문과 대상을 골라 주세요`;
      if (r.value === "") return `${n}: 비교할 값을 정해 주세요`;
      const source = questionById.get(r.sourceQuestionId);
      const value = NUMERIC.includes(source?.type ?? "") ? Number(r.value) : r.value;
      if (typeof value === "number" && Number.isNaN(value)) return `${n}: 숫자를 입력해 주세요`;
      out.push({ ...r, sourceQuestionId: r.sourceQuestionId, targetId: r.targetId, value });
    }
    return out;
  };

  const save = async () => {
    const result = validate();
    if (typeof result === "string") return setProblem(result);
    setProblem(null);
    // 실패하면 editor.error가 채워지고 다이얼로그는 열어 둔다
    if (await editor.saveLogic(result)) setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setRules(form.logic.map(toDraft));
          setProblem(null);
          editor.clearError();
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          분기 규칙{form.logic.length > 0 && ` ${form.logic.length}`}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] max-w-[820px] overflow-y-auto">
        <div className="space-y-2">
          <DialogTitle>분기 규칙</DialogTitle>
          <DialogDescription>답변에 따라 질문을 보여 주거나 섹션을 건너뛰어요. 섹션은 앞으로만 건너뛸 수 있어요.</DialogDescription>
        </div>

        <ul className="mt-6 space-y-4">
          {rules.length === 0 && <li className="py-8 text-center text-body-small text-muted">아직 규칙이 없어요</li>}
          {rules.map((r, i) => {
            const source = r.sourceQuestionId === "" ? undefined : questionById.get(r.sourceQuestionId);
            const sourceSection = source ? sectionIndex(source.sectionId) : -1;
            const joinsEarlier =
              r.action === "SHOW" && rules.slice(0, i).some((x) => x.action === "SHOW" && x.targetId === r.targetId && r.targetId !== "");
            return (
              <li key={r.id} className="space-y-3 rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-caption font-medium text-muted">규칙 {i + 1}</span>
                  <button type="button" aria-label={`규칙 ${i + 1} 삭제`} className="rounded-md p-1 hover:bg-disabled" onClick={() => setRules((all) => all.filter((_, j) => j !== i))}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
                {joinsEarlier && (
                  <select className={select} aria-label="앞 규칙과 결합" value={r.combine} onChange={(e) => update(i, { combine: e.target.value as "AND" | "OR" })}>
                    <option value="AND">그리고 (앞 규칙도 맞아야 해요)</option>
                    <option value="OR">또는 (앞 규칙 중 하나만 맞아도 돼요)</option>
                  </select>
                )}
                <div className="flex flex-wrap items-center gap-2 text-body-small">
                  <span>만약</span>
                  <select
                    className={`${select} max-w-[220px]`}
                    aria-label="조건 질문"
                    value={r.sourceQuestionId}
                    onChange={(e) => {
                      const id = e.target.value === "" ? "" : Number(e.target.value);
                      const q = id === "" ? undefined : questionById.get(id);
                      update(i, { sourceQuestionId: id, operator: operatorsFor(q)[0], value: "", targetId: "" });
                    }}
                  >
                    <option value="">질문 고르기</option>
                    {questions.map((q) => (
                      <option key={q.id} value={q.id}>
                        {label(q)}
                      </option>
                    ))}
                  </select>
                  <span>이(가)</span>
                  {source && usesOptions(source.type) ? (
                    <select className={select} aria-label="선택지" value={r.value} onChange={(e) => update(i, { value: e.target.value })}>
                      <option value="">선택지 고르기</option>
                      {source.options.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className={`${select} w-28`}
                      aria-label="비교할 값"
                      inputMode={source && NUMERIC.includes(source.type) ? "decimal" : undefined}
                      value={r.value}
                      onChange={(e) => update(i, { value: e.target.value })}
                    />
                  )}
                  <select className={select} aria-label="비교 방법" value={r.operator} onChange={(e) => update(i, { operator: e.target.value as LogicOperator })}>
                    {operatorsFor(source).map((op) => (
                      <option key={op} value={op}>
                        {OPERATOR_LABEL[op]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-body-small">
                  <span>이면</span>
                  <select
                    className={select}
                    aria-label="동작"
                    value={r.action}
                    onChange={(e) => update(i, { action: e.target.value as LogicAction, targetId: "" })}
                  >
                    <option value="SHOW">이 질문을 보여 줘요</option>
                    <option value="GO_TO_SECTION">이 섹션으로 건너뛰어요</option>
                  </select>
                  <select
                    className={`${select} max-w-[260px]`}
                    aria-label="대상"
                    value={r.targetId}
                    onChange={(e) => update(i, { targetId: e.target.value === "" ? "" : Number(e.target.value) })}
                  >
                    <option value="">{r.action === "SHOW" ? "질문 고르기" : "섹션 고르기"}</option>
                    {r.action === "SHOW"
                      ? questions
                          .filter((q) => q.id !== r.sourceQuestionId)
                          .map((q) => (
                            <option key={q.id} value={q.id}>
                              {label(q)}
                            </option>
                          ))
                      : sections.map((s, si) => (
                          <option key={s.id} value={s.id} disabled={sourceSection >= 0 && si <= sourceSection}>
                            섹션 {si + 1} · {s.title}
                          </option>
                        ))}
                  </select>
                </div>
              </li>
            );
          })}
        </ul>

        <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={addRule}>
          <Plus className="size-4" />
          규칙 추가
        </Button>

        {(problem || editor.error) && (
          <p role="alert" className="mt-4 rounded-md bg-error-bg px-4 py-3 text-body-small text-error">
            {problem ?? editor.error}
          </p>
        )}

        <DialogFooter className="mt-6">
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              취소
            </Button>
          </DialogClose>
          <Button type="button" disabled={editor.saving} onClick={save}>
            {editor.saving ? "저장 중…" : "저장"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
