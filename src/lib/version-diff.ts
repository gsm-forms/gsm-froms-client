import { QUESTION_TYPE_LABEL, type Choice, type Question } from "./form-types";
import type { VersionContent } from "./publishing";

export type Change = { kind: "added" | "changed" | "removed"; title: string; detail: string };

const labels = (choices: Choice[]) => new Map(choices.map((c) => [c.id, c.label]));

function choiceChanges(before: Choice[], after: Choice[]): string[] {
  const b = labels(before);
  const a = labels(after);
  const out: string[] = [];
  for (const [id, label] of a) {
    if (!b.has(id)) out.push(`선택지 ‘${label}’을(를) 추가했어요`);
    else if (b.get(id) !== label) out.push(`선택지 ‘${b.get(id)}’을(를) ‘${label}’(으)로 바꿨어요`);
  }
  for (const [id, label] of b) if (!a.has(id)) out.push(`선택지 ‘${label}’을(를) 지웠어요`);
  return out;
}

function questionChanges(before: Question, after: Question): string[] {
  const out: string[] = [];
  if (before.title !== after.title) out.push(`제목을 ‘${before.title}’에서 ‘${after.title}’(으)로 바꿨어요`);
  if (before.type !== after.type) out.push(`유형을 ${QUESTION_TYPE_LABEL[before.type]}에서 ${QUESTION_TYPE_LABEL[after.type]}(으)로 바꿨어요`);
  if (before.required !== after.required) out.push(after.required ? "필수 질문으로 바꿨어요" : "필수가 아닌 질문으로 바꿨어요");
  if ((before.description ?? "") !== (after.description ?? "")) out.push("설명을 바꿨어요");
  out.push(...choiceChanges(before.options, after.options), ...choiceChanges(before.rows, after.rows));
  if (JSON.stringify(before.validation) !== JSON.stringify(after.validation)) out.push("입력 조건을 바꿨어요");
  return out;
}

/** 앞 버전에서 이 버전으로 바뀐 질문들. 질문 id로 짝을 맞춘다 */
export function diffVersions(prev: VersionContent | null, next: VersionContent): Change[] {
  if (!prev) return [];
  const before = new Map(prev.questions.map((q) => [q.id, q]));
  const after = new Map(next.questions.map((q) => [q.id, q]));
  const out: Change[] = [];
  for (const q of next.questions) {
    const old = before.get(q.id);
    if (!old) {
      out.push({ kind: "added", title: q.title, detail: `${QUESTION_TYPE_LABEL[q.type]} 질문을 새로 넣었어요` });
      continue;
    }
    const detail = questionChanges(old, q);
    if (detail.length) out.push({ kind: "changed", title: q.title, detail: detail.join(". ") + "." });
  }
  for (const q of prev.questions) {
    if (!after.has(q.id)) out.push({ kind: "removed", title: q.title, detail: "질문을 지웠어요" });
  }
  return out;
}
