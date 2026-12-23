// 서버 폼 상태(forms.status) → 화면 문구. 디자인 홈 카드의 상태 표기와 같다.
export const FORM_STATUSES = [
  "DRAFT",
  "SCHEDULED",
  "PUBLISHED",
  "PAUSED",
  "CLOSED",
  "ARCHIVED",
] as const;
export type FormStatus = (typeof FORM_STATUSES)[number];

export const FORM_STATUS_LABEL: Record<FormStatus, string> = {
  DRAFT: "초안",
  SCHEDULED: "게시 예약",
  PUBLISHED: "응답 받는 중",
  PAUSED: "일시정지",
  CLOSED: "마감",
  ARCHIVED: "보관",
};
