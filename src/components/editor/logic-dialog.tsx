"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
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

const input = "h-10 min-w-0 rounded-md border border-border-input bg-surface px-3 text-body-small hover:border-border-strong focus-visible:border-brand";

type Draft = Omit<LogicRule, "value" | "sourceQuestionId" | "targetId"> & {
  sourceQuestionId: number | "";
  targetId: number | "";
  value: string;
};

const toDraft = (r: LogicRule): Draft => ({ ...r, value: Array.isArray(r.value) ? r.value.join(",") : String(r.value) });

/**
 * 분기 규칙 편집 창. open을 넘기면 바깥(질문 더보기 메뉴)에서 열고 닫고, 넘기지 않으면 자체 버튼으로 연다.
 */
export function LogicDialog({
  editor,
  open: openProp,
  onOpenChange,
}: {
  editor: FormEditor;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const form = editor.form!;
  const controlled = openProp !== undefined;
  const [openState, setOpenState] = useState(false);
  const open = controlled ? openProp : openState;
  const [rules, setRules] = useState<Draft[]>([]);
  // 열릴 때마다 저장된 규칙으로 초안을 새로 만든다
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setRules(form.logic.map(toDraft));
  }
  const setOpen = (next: boolean) => {
    if (next) editor.clearError();
    if (!controlled) setOpenState(next);
    onOpenChange?.(next);
  };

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
    if (typeof result === "string") {
      toast(result);
      return;
    }
    // 실패하면 토스트로 알리고 다이얼로그는 열어 둔다
    if (await editor.saveLogic(result)) setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!controlled && (
        <DialogTrigger asChild>
          <Button variant="secondary" size="sm">
            분기 규칙{form.logic.length > 0 && ` ${form.logic.length}`}
          </Button>
        </DialogTrigger>
      )}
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
                  <Select
                    size="sm"
                    className="w-auto"
                    aria-label="앞 규칙과 결합"
                    value={r.combine}
                    onValueChange={(v) => update(i, { combine: v as "AND" | "OR" })}
                    options={[
                      { value: "AND", label: "그리고 (앞 규칙도 맞아야 해요)" },
                      { value: "OR", label: "또는 (앞 규칙 중 하나만 맞아도 돼요)" },
                    ]}
                  />
                )}
                <div className="flex flex-wrap items-center gap-2 text-body-small">
                  <span>만약</span>
                  <Select
                    size="sm"
                    className="w-[220px]"
                    aria-label="조건 질문"
                    placeholder="질문 고르기"
                    value={String(r.sourceQuestionId)}
                    onValueChange={(v) => {
                      const id = Number(v);
                      update(i, { sourceQuestionId: id, operator: operatorsFor(questionById.get(id))[0], value: "", targetId: "" });
                    }}
                    options={questions.map((q) => ({ value: String(q.id), label: label(q) }))}
                  />
                  <span>이(가)</span>
                  {source && usesOptions(source.type) ? (
                    <Select
                      size="sm"
                      className="w-40"
                      aria-label="선택지"
                      placeholder="선택지 고르기"
                      value={r.value}
                      onValueChange={(v) => update(i, { value: v })}
                      options={source.options.map((o) => ({ value: o.id, label: o.label }))}
                    />
                  ) : (
                    <input
                      className={`${input} w-28`}
                      aria-label="비교할 값"
                      inputMode={source && NUMERIC.includes(source.type) ? "decimal" : undefined}
                      value={r.value}
                      onChange={(e) => update(i, { value: e.target.value })}
                    />
                  )}
                  <Select
                    size="sm"
                    className="w-36"
                    aria-label="비교 방법"
                    value={r.operator}
                    onValueChange={(v) => update(i, { operator: v as LogicOperator })}
                    options={operatorsFor(source).map((op) => ({ value: op, label: OPERATOR_LABEL[op] }))}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-body-small">
                  <span>이면</span>
                  <Select
                    size="sm"
                    className="w-48"
                    aria-label="동작"
                    value={r.action}
                    onValueChange={(v) => update(i, { action: v as LogicAction, targetId: "" })}
                    options={[
                      { value: "SHOW", label: "이 질문을 보여 줘요" },
                      { value: "GO_TO_SECTION", label: "이 섹션으로 건너뛰어요" },
                    ]}
                  />
                  <Select
                    size="sm"
                    className="w-[260px]"
                    aria-label="대상"
                    placeholder={r.action === "SHOW" ? "질문 고르기" : "섹션 고르기"}
                    value={String(r.targetId)}
                    onValueChange={(v) => update(i, { targetId: Number(v) })}
                    options={
                      r.action === "SHOW"
                        ? questions.filter((q) => q.id !== r.sourceQuestionId).map((q) => ({ value: String(q.id), label: label(q) }))
                        : sections.map((s, si) => ({
                            value: String(s.id),
                            label: `섹션 ${si + 1} · ${s.title}`,
                            disabled: sourceSection >= 0 && si <= sourceSection,
                          }))
                    }
                  />
                </div>
              </li>
            );
          })}
        </ul>

        <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={addRule}>
          <Plus className="size-4" />
          규칙 추가
        </Button>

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
