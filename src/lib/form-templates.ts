import type { QuestionType } from "./form-types";

/** 피그마 O19 "기본 템플릿". 서버에 템플릿 API가 없어서 폼을 만든 뒤 섹션과 질문을 차례로 채운다 */
export type TemplateQuestion = {
  type: QuestionType;
  title: string;
  required?: boolean;
  options?: string[];
  validation?: Record<string, unknown>;
};

export type FormTemplate = {
  id: string;
  title: string;
  /** 카드 아래 줄. 질문 수는 questions에서 센다 */
  hint: string;
  sectionTitle: string;
  questions: TemplateQuestion[];
};

export const FORM_TEMPLATES: FormTemplate[] = [
  {
    id: "event-demand",
    title: "행사 수요조사",
    hint: "원하는 프로그램을 물어요",
    sectionTitle: "기본 정보",
    questions: [
      { type: "MULTI_CHOICE", title: "참여하고 싶은 프로그램을 골라 주세요", required: true, options: ["공연", "체험 부스", "전시", "스포츠", "먹거리"] },
      { type: "LONG_TEXT", title: "그 프로그램을 고른 이유가 있나요?" },
      { type: "DATE", title: "참여할 수 있는 날짜를 알려 주세요" },
      { type: "SHORT_TEXT", title: "가장 기대되는 것은 무엇인가요?" },
      { type: "LONG_TEXT", title: "바라는 점이 있다면 적어 주세요" },
    ],
  },
  {
    id: "join",
    title: "참가 신청",
    hint: "참가 종목을 받아요",
    sectionTitle: "참가 신청",
    questions: [
      { type: "SINGLE_CHOICE", title: "참가할 종목을 골라 주세요", required: true, options: ["축구", "농구", "피구", "배드민턴"] },
      { type: "SHORT_TEXT", title: "팀 이름", required: true },
      { type: "NUMBER", title: "팀 인원" },
      { type: "TIME", title: "연락 가능한 시간" },
    ],
  },
  {
    id: "satisfaction",
    title: "만족도 조사",
    hint: "점수와 의견을 받아요",
    sectionTitle: "만족도",
    questions: [
      { type: "SCALE", title: "전체적으로 얼마나 만족하나요?", required: true, validation: { min: 1, max: 5, minLabel: "전혀 아니다", maxLabel: "매우 그렇다" } },
      { type: "LONG_TEXT", title: "좋았던 점을 알려 주세요" },
      { type: "LONG_TEXT", title: "아쉬웠던 점을 알려 주세요" },
      { type: "SINGLE_CHOICE", title: "다음에도 참여하고 싶나요?", options: ["네", "아니요", "잘 모르겠어요"] },
      { type: "SCALE", title: "친구에게 추천하고 싶은 정도", validation: { min: 1, max: 5, minLabel: "전혀 아니다", maxLabel: "매우 그렇다" } },
      { type: "LONG_TEXT", title: "그 밖의 의견이 있다면 적어 주세요" },
    ],
  },
  {
    id: "roster",
    title: "명단 조사",
    hint: "사이즈와 수량을 받아요",
    sectionTitle: "명단",
    questions: [
      { type: "DROPDOWN", title: "사이즈", required: true, options: ["S", "M", "L", "XL"] },
      { type: "NUMBER", title: "수량", required: true },
      { type: "SHORT_TEXT", title: "비고" },
    ],
  },
];
