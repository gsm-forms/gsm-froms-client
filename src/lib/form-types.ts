import type { FormRole } from "./forms";
import type { FormStatus } from "./form-status";

export const QUESTION_TYPES = [
  "SHORT_TEXT",
  "LONG_TEXT",
  "SINGLE_CHOICE",
  "MULTI_CHOICE",
  "DROPDOWN",
  "NUMBER",
  "DATE",
  "TIME",
  "SCALE",
  "RANKING",
  "GRID",
  "FILE",
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  SHORT_TEXT: "단답형",
  LONG_TEXT: "장문형",
  SINGLE_CHOICE: "단일 선택",
  MULTI_CHOICE: "복수 선택",
  DROPDOWN: "드롭다운",
  NUMBER: "숫자",
  DATE: "날짜",
  TIME: "시간",
  SCALE: "척도",
  RANKING: "순위",
  GRID: "표",
  FILE: "파일 업로드",
};

/** 피그마 GSM/Type select 메뉴의 묶음 */
export const QUESTION_TYPE_GROUPS: { label: string; types: QuestionType[] }[] = [
  { label: "텍스트", types: ["SHORT_TEXT", "LONG_TEXT", "NUMBER"] },
  { label: "선택", types: ["SINGLE_CHOICE", "MULTI_CHOICE", "DROPDOWN"] },
  { label: "날짜", types: ["DATE", "TIME"] },
  { label: "평가", types: ["SCALE", "RANKING", "GRID"] },
  { label: "파일", types: ["FILE"] },
];

export type Choice = { id: string; label: string };
/** 서버로 보낼 때: 기존 선택지는 id를 유지하고, 새 선택지는 id 없이 보낸다 */
export type ChoiceInput = { id?: string; label: string };

export type Question = {
  id: number;
  sectionId: number;
  type: QuestionType;
  title: string;
  description: string | null;
  required: boolean;
  options: Choice[];
  rows: Choice[];
  validation: Record<string, unknown> | null;
  /** 응답자에게 선택지 순서를 섞어 보여 줄지 (단일·다중·드롭다운). 서버가 아직 안 주면 섞지 않는다 */
  shuffleOptions?: boolean;
  order: number;
};

export type Section = {
  id: number;
  title: string;
  description: string | null;
  order: number;
};

export const LOGIC_OPERATORS = ["EQUALS", "NOT_EQUALS", "CONTAINS", "GT", "GTE", "LT", "LTE"] as const;
export type LogicOperator = (typeof LOGIC_OPERATORS)[number];
export type LogicAction = "SHOW" | "GO_TO_SECTION";

/** 분기 규칙. SHOW면 targetId가 질문, GO_TO_SECTION이면 섹션 */
export type LogicRule = {
  id: string;
  sourceQuestionId: number;
  operator: LogicOperator;
  value: string | number | string[];
  action: LogicAction;
  targetId: number;
  combine: "AND" | "OR";
};

export type Visibility = "LINK" | "LISTED";
export type Anonymity = "NAMED" | "CREATOR_ANONYMOUS" | "UNLINKED";
export type ResultVisibility = "PRIVATE" | "AFTER_CLOSE" | "PUBLIC";

export type FormSettings = {
  visibility: Visibility;
  openAt: string | null;
  closeAt: string | null;
  allowEdit: boolean;
  editUntil: string | null;
  anonymity: Anonymity;
  /** 투표 폼. 서버가 개별 응답·내보내기·정원을 막고, 마감 전에는 집계도 숨긴다 */
  voteMode?: boolean;
  resultVisibility: ResultVisibility;
};

/** 응답 대상 조건. CUSTOM은 명단(roster)의 학생 id를 직접 지정한다 */
export type Audience =
  | { type: "ALL" }
  | { type: "GRADE"; grades: number[] }
  | { type: "CLASS"; classes: { grade: number; classNum: number }[] }
  | { type: "CUSTOM"; studentIds: number[] };

/** GET /forms/:id */
export type FormDetail = {
  id: number;
  title: string;
  description: string | null;
  /** 표지 이미지. 없으면 null */
  cover?: { fileId: string; url: string } | null;
  sections: Section[];
  questions: Question[];
  /** 설문(기본) 또는 신청. 신청은 한 사람이 한 번만 접수하고, 접수 번호가 있고, 마감 전에 취소·다시 신청할 수 있다. 서버가 안 주면 설문 */
  kind?: "SURVEY" | "APPLICATION";
  logic: LogicRule[];
  /** 일시정지한 시각과 사람 (피그마 S1-1). 서버가 아직 안 주면 마감 안내만 보인다 */
  pausedAt?: string | null;
  pausedBy?: { name: string } | null;
  settings: FormSettings;
  status: FormStatus;
  role: FormRole;
};

const CHOICE_TYPES: QuestionType[] = [
  "SINGLE_CHOICE",
  "MULTI_CHOICE",
  "DROPDOWN",
  "RANKING",
  "GRID",
];
export const usesOptions = (type: QuestionType) => CHOICE_TYPES.includes(type);
/** 선택지 섞기를 켤 수 있는 유형. 순위는 응답자가 순서를 정하는 것이라 뺀다 */
export const canShuffle = (type: QuestionType) => type === "SINGLE_CHOICE" || type === "MULTI_CHOICE" || type === "DROPDOWN";

const defaultOptions = (): ChoiceInput[] => [{ label: "옵션 1" }, { label: "옵션 2" }];
const defaultRows = (): ChoiceInput[] => [{ label: "행 1" }];

/**
 * 유형을 바꿀 때 서버가 요구하는 값을 채운다.
 * 선택형은 선택지가 2개 이상, GRID는 행이 1개 이상 있어야 하고,
 * 서버는 새 유형이 쓰지 않는 값과 validation을 비운다.
 */
export function typeChangeFields(to: QuestionType, from?: QuestionType) {
  const fields: {
    options?: ChoiceInput[];
    rows?: ChoiceInput[];
    validation?: Record<string, unknown>;
  } = {};
  if (usesOptions(to) && !(from && usesOptions(from))) fields.options = defaultOptions();
  if (to === "GRID" && from !== "GRID") fields.rows = defaultRows();
  if (to === "SCALE") fields.validation = { min: 1, max: 5 };
  return fields;
}

/** 초안과 일시정지 상태의 폼만 고칠 수 있다 */
export const isEditableStatus = (status: FormStatus) =>
  status === "DRAFT" || status === "PAUSED";
