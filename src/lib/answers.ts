import type { Choice, LogicRule, Question, Section } from "./form-types";
import { fileLimits } from "./response-files";

/**
 * 응답 값의 모양 (질문 유형별)
 * - SHORT_TEXT, LONG_TEXT: string
 * - NUMBER, SCALE: number
 * - SINGLE_CHOICE, DROPDOWN: 선택지 id
 * - MULTI_CHOICE, RANKING: 선택지 id 배열 (RANKING은 순위 순서)
 * - DATE: "YYYY-MM-DD", TIME: "HH:mm"
 * - GRID: { [행 id]: 열 id }
 */
export type AnswerValue = string | number | string[] | Record<string, string>;
export type Answers = Record<number, AnswerValue | undefined>;

export const isEmpty = (v: AnswerValue | undefined) =>
  v === undefined ||
  v === "" ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);

// ---- 분기 ----

function matches(rule: LogicRule, answer: AnswerValue | undefined): boolean {
  if (isEmpty(answer)) return rule.operator === "NOT_EQUALS";
  const { operator, value } = rule;
  const list = Array.isArray(answer) ? answer : null;
  switch (operator) {
    case "EQUALS":
      if (list) {
        const want = Array.isArray(value) ? value : [String(value)];
        return want.length === list.length && want.every((v) => list.includes(v));
      }
      return String(answer) === String(value);
    case "NOT_EQUALS":
      return !matches({ ...rule, operator: "EQUALS" }, answer);
    case "CONTAINS": {
      const want = Array.isArray(value) ? value : [String(value)];
      if (list) return want.some((v) => list.includes(v));
      return want.some((v) => String(answer).includes(v));
    }
    default: {
      const a = Number(answer);
      const v = Number(value);
      if (Number.isNaN(a) || Number.isNaN(v)) return false;
      return operator === "GT" ? a > v : operator === "GTE" ? a >= v : operator === "LT" ? a < v : a <= v;
    }
  }
}

/** 규칙들을 combine(AND/OR)으로 차례로 묶는다. 첫 규칙의 combine은 쓰지 않는다 */
function allHold(rules: LogicRule[], answers: Answers): boolean {
  return rules.reduce(
    (acc, rule, i) => {
      const ok = matches(rule, answers[rule.sourceQuestionId]);
      return i === 0 ? ok : rule.combine === "OR" ? acc || ok : acc && ok;
    },
    true,
  );
}

/** SHOW 규칙이 걸린 질문은 조건이 맞을 때만 보인다. 규칙이 없으면 늘 보인다 */
export function isVisible(question: Question, logic: LogicRule[], answers: Answers, visible?: (id: number) => boolean) {
  const rules = logic.filter((r) => r.action === "SHOW" && r.targetId === question.id);
  if (rules.length === 0) return true;
  // 조건이 되는 질문이 숨겨져 있으면 그 답은 없는 것으로 본다
  const effective = visible
    ? Object.fromEntries(Object.entries(answers).filter(([id]) => visible(Number(id))))
    : answers;
  return allHold(rules, effective as Answers);
}

/** 한 섹션에서 지금 보이는 질문 */
export function visibleQuestions(questions: Question[], logic: LogicRule[], answers: Answers): Question[] {
  // 질문 순서대로 계산하면 앞 질문의 보임 여부를 뒤 질문이 쓸 수 있다
  const shown = new Map<number, boolean>();
  for (const q of questions) {
    shown.set(q.id, isVisible(q, logic, answers, (id) => shown.get(id) ?? true));
  }
  return questions.filter((q) => shown.get(q.id));
}

/** 현재 섹션 다음에 갈 섹션 인덱스. 건너뛰기 규칙이 맞으면 그 섹션, 아니면 바로 다음 */
export function nextSectionIndex(
  sections: Section[],
  current: number,
  sectionQuestions: Question[],
  logic: LogicRule[],
  answers: Answers,
): number {
  const ids = new Set(sectionQuestions.map((q) => q.id));
  const jump = logic.find(
    (r) =>
      r.action === "GO_TO_SECTION" &&
      ids.has(r.sourceQuestionId) &&
      sections.findIndex((s) => s.id === r.targetId) > current &&
      matches(r, answers[r.sourceQuestionId]),
  );
  return jump ? sections.findIndex((s) => s.id === jump.targetId) : current + 1;
}

/** 이 응답이 실제로 거쳐 간 질문. 여기 없는 질문은 분기로 건너뛴 것이다 */
export function reachedQuestionIds(sections: Section[], questions: Question[], logic: LogicRule[], answers: Answers): Set<number> {
  const ordered = [...sections].sort((a, b) => a.order - b.order);
  const reached = new Set<number>();
  for (let i = 0; i < ordered.length; ) {
    const inSection = questions.filter((q) => q.sectionId === ordered[i].id).sort((a, b) => a.order - b.order);
    const shown = visibleQuestions(inSection, logic, answers);
    shown.forEach((q) => reached.add(q.id));
    i = nextSectionIndex(ordered, i, shown, logic, answers);
  }
  return reached;
}

// ---- 검증 ----

const num = (v: unknown) => (typeof v === "number" ? v : undefined);

/** 질문 하나의 응답을 확인한다. 문제가 없으면 null */
export function validateAnswer(q: Question, value: AnswerValue | undefined): string | null {
  if (isEmpty(value)) return q.required ? "필수 질문이에요" : null;
  const v = q.validation ?? {};
  switch (q.type) {
    case "SHORT_TEXT":
    case "LONG_TEXT": {
      const text = String(value);
      const min = num(v.minLength);
      const max = num(v.maxLength);
      if (min !== undefined && text.length < min) return `${min}자 이상 입력해 주세요`;
      if (max !== undefined && text.length > max) return `${max}자까지 입력할 수 있어요`;
      if (typeof v.regex === "string") {
        try {
          if (!new RegExp(v.regex, "u").test(text)) return "형식이 맞지 않아요";
        } catch {
          // 서버가 저장할 때 정규식을 확인하므로 여기서는 넘어간다
        }
      }
      return null;
    }
    case "NUMBER": {
      const n = Number(value);
      if (Number.isNaN(n)) return "숫자를 입력해 주세요";
      if (v.integer === true && !Number.isInteger(n)) return "정수만 입력할 수 있어요";
      if (num(v.min) !== undefined && n < num(v.min)!) return `${v.min} 이상이어야 해요`;
      if (num(v.max) !== undefined && n > num(v.max)!) return `${v.max} 이하여야 해요`;
      return null;
    }
    case "MULTI_CHOICE": {
      const count = (value as string[]).length;
      if (num(v.minSelect) !== undefined && count < num(v.minSelect)!) return `${v.minSelect}개 이상 골라 주세요`;
      if (num(v.maxSelect) !== undefined && count > num(v.maxSelect)!) return `${v.maxSelect}개까지 고를 수 있어요`;
      return null;
    }
    case "GRID": {
      const answered = Object.keys(value as Record<string, string>).length;
      if (q.required && answered < q.rows.length) return "모든 행에 답해 주세요";
      return null;
    }
    case "FILE": {
      const max = fileLimits(q).maxFiles;
      return (value as string[]).length > max ? `파일은 ${max}개까지 올릴 수 있어요` : null;
    }
    case "RANKING":
      return (value as string[]).length < q.options.length ? "모든 항목의 순위를 정해 주세요" : null;
    default:
      return null;
  }
}

/** 보이는 질문만 검사한다. 질문 id → 오류 문구 */
export function validateSection(questions: Question[], answers: Answers): Record<number, string> {
  const errors: Record<number, string> = {};
  for (const q of questions) {
    const message = validateAnswer(q, answers[q.id]);
    if (message) errors[q.id] = message;
  }
  return errors;
}

/** 서버로 보낼 응답: 보이지 않는 질문과 빈 값은 뺀다 */
export function collectAnswers(visible: Question[], answers: Answers): Record<string, AnswerValue> {
  const out: Record<string, AnswerValue> = {};
  for (const q of visible) {
    const v = answers[q.id];
    if (!isEmpty(v)) out[q.id] = v as AnswerValue;
  }
  return out;
}

export const choiceLabel = (choices: Choice[], id: string) => choices.find((c) => c.id === id)?.label ?? id;

const dateLabel = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" });

/** 응답 값을 사람이 읽을 문장으로 바꾼다 (개별 응답 보기, 내보내기 미리보기용) */
export function formatAnswer(q: Question, value: AnswerValue | undefined): string {
  if (isEmpty(value)) return "응답 없음";
  switch (q.type) {
    case "SINGLE_CHOICE":
    case "DROPDOWN":
      return choiceLabel(q.options, String(value));
    case "MULTI_CHOICE":
      return (value as string[]).map((id) => choiceLabel(q.options, id)).join(", ");
    case "RANKING":
      return (value as string[]).map((id, i) => `${i + 1}. ${choiceLabel(q.options, id)}`).join("  ");
    case "GRID":
      return Object.entries(value as Record<string, string>)
        .map(([row, col]) => `${choiceLabel(q.rows, row)}: ${choiceLabel(q.options, col)}`)
        .join(", ");
    case "FILE":
      return `파일 ${(value as string[]).length}개`;
    case "SCALE":
      // 피그마 V4: "4점 (5점 만점)"
      return `${value}점 (${Number(q.validation?.max ?? 5)}점 만점)`;
    case "DATE": {
      // "2026-12-11" → "12월 11일". 내 시간대 자정으로 읽어야 날짜가 밀리지 않는다
      const [y, m, d] = String(value).split("-").map(Number);
      return y && m && d ? dateLabel.format(new Date(y, m - 1, d)) : String(value);
    }
    default:
      return String(value);
  }
}
