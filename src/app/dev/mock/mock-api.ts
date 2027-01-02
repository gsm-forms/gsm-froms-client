"use client";

// 디자인 비교용 가짜 API. /dev/mock/... 화면에서만 불러오고, 개발 서버에서만 동작한다.
// 피그마 예시(학교 축제 프로그램 수요조사)와 같은 데이터를 돌려준다.

import type { FormDetail, Question } from "@/lib/form-types";

const iso = (s: string) => new Date(s).toISOString();
const choices = (...labels: string[]) => labels.map((label, i) => ({ id: `c${i + 1}`, label }));

const q = (id: number, sectionId: number, order: number, patch: Partial<Question>): Question => ({
  id,
  sectionId,
  order,
  type: "SHORT_TEXT",
  title: "",
  description: null,
  required: false,
  options: [],
  rows: [],
  validation: null,
  ...patch,
});

// /respond?types=1: 순위·표·긴 글 같은 질문 유형 화면 확인용
const TYPES_SAMPLE = {
  sections: [{ id: 4, title: "공연 준비", description: null, order: 1 }],
  questions: [
    q(7, 4, 1, { type: "RANKING", title: "하고 싶은 공연 순서", required: true, options: choices("오프닝 무대", "점심시간 버스킹", "폐막 무대") }),
    q(8, 4, 2, { type: "GRID", title: "리허설 가능한 시간", required: true, rows: choices("12월 10일 (목) 방과후", "12월 11일 (금) 점심시간", "12월 11일 (금) 방과후"), options: choices("가능", "어려움") }),
    q(9, 4, 3, { type: "LONG_TEXT", title: "공연 소개", validation: { maxLength: 300 } }),
  ],
  logic: [],
};

const status = (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("status")) || "PUBLISHED";

// ?application=1 이면 신청 폼, &cancelled=1 이면 내 신청이 취소된 상태
const qs = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
const application = qs.get("application") === "1";
const cancelled = qs.get("cancelled") === "1";

export const MOCK_FORM: FormDetail = {
  id: 1,
  ...(application && { kind: "APPLICATION" as const }),
  title: "학교 축제 프로그램 수요조사",
  description: "올해 축제에서 운영할 프로그램을 정하기 위한 설문이에요. 5분 정도 걸려요.",
  cover: typeof window !== "undefined" && new URLSearchParams(window.location.search).get("cover") ? { fileId: "00000000-0000-4000-8000-000000000001", url: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="558" height="140"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3e0fb"/><stop offset="1" stop-color="#ffe4d6"/></linearGradient></defs><rect width="558" height="140" fill="url(#g)"/></svg>') } : null,
  status: status as FormDetail["status"],
  ...(status === "PAUSED" && { pausedAt: iso("2026-12-08T15:00:00+09:00"), pausedBy: { name: "김지민" } }),
  role: typeof window !== "undefined" && new URLSearchParams(window.location.search).get("role") === "VIEWER" ? "VIEWER" : "OWNER",
  sections: [
    { id: 1, title: "기본 정보", description: null, order: 1 },
    { id: 2, title: "공연 신청", description: null, order: 2 },
    { id: 3, title: "부스 신청", description: null, order: 3 },
  ],
  questions: [
    q(1, 1, 1, { type: "SINGLE_CHOICE", title: "참여하고 싶은 프로그램은 무엇인가요?", required: true, options: choices("공연", "체험 부스", "스포츠") }),
    q(2, 1, 2, { type: "SCALE", title: "이번 축제 준비에 얼마나 만족하나요?", validation: { min: 1, max: 5, minLabel: "전혀 아니다", maxLabel: "매우 그렇다" } }),
    q(3, 1, 3, { type: "DATE", title: "행사에 참여할 수 있는 날짜와 시간" }),
    q(4, 2, 1, { type: "SHORT_TEXT", title: "공연 팀 이름", required: true }),
    q(5, 2, 2, { type: "NUMBER", title: "팀 인원" }),
    q(6, 3, 1, { type: "LONG_TEXT", title: "부스 주제" }),
  ],
  logic: [],
  settings: {
    visibility: "LINK",
    openAt: iso("2026-12-04T09:00:00+09:00"),
    closeAt: iso("2026-12-25T18:00:00+09:00"),
    allowEdit: true,
    editUntil: null,
    anonymity: "NAMED",
    resultVisibility: "PRIVATE",
    // ?vote=1 이면 투표 폼
    voteMode: typeof window !== "undefined" && !!new URLSearchParams(window.location.search).get("vote"),
  },
};

// ?design=editor: 피그마 편집 화면(156:900)과 같은 내용. 날짜·시간 질문 유형은 없어서 날짜로 대신한다
if (qs.get("design") === "editor") {
  MOCK_FORM.status = "DRAFT";
  MOCK_FORM.description = "올해 축제에서 운영할 프로그램을 정하려고 해요. 1분이면 끝나요.";
  MOCK_FORM.questions = [
    q(1, 1, 1, { type: "SCALE", title: "이번 축제 준비에 얼마나 만족하나요?", validation: { min: 1, max: 5, minLabel: "전혀 아니다", maxLabel: "매우 그렇다" } }),
    q(2, 1, 2, { type: "DATE", title: "행사에 참여할 수 있는 날짜와 시간을 알려 주세요." }),
    q(3, 1, 3, { type: "SHORT_TEXT" }),
    q(4, 2, 1, { type: "SHORT_TEXT", title: "공연 팀 이름을 알려 주세요." }),
    q(6, 3, 1, { type: "LONG_TEXT", title: "어떤 주제로 부스를 운영하고 싶나요?" }),
  ];
}

const names = ["이서아", "박도윤", "김가온", "한지우", "최유나", "강서진", "정하준", "김나래", "홍민재", "고은우"];
const numbers = [2306, 2115, 2412, 2205, 2309, 2120, 2401, 2218, 2104, 2316];
const responses = names.map((name, i) => ({
  id: i + 1,
  submittedAt: iso(`2026-12-0${5 + Math.floor(i / 3)}T${String(8 + i).padStart(2, "0")}:${String((i * 17) % 60).padStart(2, "0")}:00+09:00`),
  updatedAt: i === 2 || i === 5 ? iso("2026-12-06T19:47:00+09:00") : null,
  respondent: { name, studentNumber: numbers[i] },
  answers: { 1: "c1", 2: 4, 3: "2026-12-11", 4: "GSM 사운드", 5: 4 } as Record<string, unknown>,
}));

const notSubmitted = [
  ["강민서", 2201, 2, 2, true],
  ["김도현", 2203, 2, 2, true],
  ["박서진", 2208, 2, 2, false],
  ["윤하은", 2302, 2, 3, true],
  ["이준호", 2311, 2, 3, true],
  ["최다온", 2501, 2, 5, true],
  ["한예린", 2505, 2, 5, true],
].map(([name, studentNumber, grade, classNum, discordLinked], i) => ({ id: i + 1, name, studentNumber, grade, classNum, discordLinked }));

const formList = [
  { id: 1, title: "학교 축제 프로그램 수요조사", status: "PUBLISHED", role: "OWNER", responseCount: 137, targetCount: 203, audienceLabel: "2학년", sendableCount: 66, openAt: iso("2026-12-04T09:00:00+09:00"), closeAt: iso("2026-12-25T18:00:00+09:00"), updatedAt: iso("2026-12-20T10:00:00+09:00") },
  { id: 2, title: "2학년 진로 상담 신청", status: "PUBLISHED", role: "OWNER", responseCount: 54, targetCount: 38, audienceLabel: "1, 2학년", sendableCount: 7, openAt: iso("2026-12-10T09:00:00+09:00"), closeAt: iso("2026-12-24T18:00:00+09:00"), updatedAt: iso("2026-12-21T10:00:00+09:00") },
  { id: 3, title: "동아리 박람회 부스 배치", status: "SCHEDULED", role: "OWNER", responseCount: 0, openAt: iso("2026-12-28T09:00:00+09:00"), closeAt: iso("2027-01-05T18:00:00+09:00"), updatedAt: iso("2026-12-22T10:00:00+09:00") },
  { id: 4, title: "기숙사 만족도 조사", status: "DRAFT", role: "OWNER", responseCount: 0, audienceLabel: null, openAt: null, closeAt: null, updatedAt: iso("2026-12-22T15:00:00+09:00") },
  { id: 5, title: "1학기 급식 설문", status: "CLOSED", role: "OWNER", responseCount: 312, openAt: iso("2026-06-01T09:00:00+09:00"), closeAt: iso("2026-06-14T18:00:00+09:00"), updatedAt: iso("2026-06-14T18:00:00+09:00") },
  { id: 6, title: "체육대회 종목 투표", status: "PAUSED", role: "OWNER", responseCount: 88, openAt: iso("2026-12-01T09:00:00+09:00"), closeAt: iso("2026-12-30T18:00:00+09:00"), updatedAt: iso("2026-12-19T10:00:00+09:00") },
];

// 공유받은 폼 탭(scope=shared)
const sharedList = [
  { id: 11, title: "학생회 공약 의견 수렴", status: "PUBLISHED", role: "VIEWER", owner: { name: "박서연" }, responseCount: 287, targetCount: 392, audienceLabel: "전교생", openAt: iso("2026-12-04T09:00:00+09:00"), closeAt: iso("2026-12-12T18:00:00+09:00"), updatedAt: iso("2026-12-10T10:00:00+09:00") },
  { id: 12, title: "코딩 캠프 참가 신청", status: "DRAFT", role: "EDITOR", owner: { name: "이준호" }, responseCount: 0, audienceLabel: null, openAt: null, closeAt: null, updatedAt: iso("2026-12-23T14:00:00+09:00") },
];

// 정원 화면의 대기열 스위치가 저장한 값
let mockWaitlist = true;

const routes: [RegExp, (url: URL) => unknown, unknown?][] = [
  [
    /^\/forms\/\d+\/options\/capacity$/,
    () => {
      const seats = new URLSearchParams(window.location.search).get("seats");
      if (!seats) return [];
      return [
        { optionId: "c1", capacity: 30, waitlist: mockWaitlist, taken: 12, waiting: 0, mine: null },
        { optionId: "c2", capacity: 20, waitlist: mockWaitlist, taken: 20, waiting: 3, mine: seats === "mine" ? { status: "WAITING", waitingNumber: 2 } : null },
      ];
    },
  ],
  [
    /^\/forms$/,
    (url) => {
      // ?empty=1 은 폼이 하나도 없는 처음 사용 화면, keyword는 제목 검색
      if (new URLSearchParams(window.location.search).get("empty")) return [];
      if (url.searchParams.get("scope") === "shared") return sharedList;
      const keyword = url.searchParams.get("keyword");
      const all = [...formList, ...sharedList];
      return keyword ? all.filter((f) => f.title.includes(keyword)) : all;
    },
    { page: 1, size: 100, totalCount: formList.length },
  ],
  [/^\/users\/me$/, () => ({ id: 1, name: "김지민", email: "s2307@gsm.hs.kr", studentNumber: 2307, grade: 2, classNum: 3, eligible: true, ineligibleReason: null, syncedAt: iso("2026-12-01"), discordLinked: true })],
  [
    /^\/notifications$/,
    () => {
      const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
      return [
        { id: 2, type: "REMINDER_SENT", title: "미제출 알림", body: "미제출 알림을 보냈어요. 57명에게 전달했고 2명은 실패했어요.", link: "/forms/1/results", read: false, createdAt: ago(60) },
        { id: 3, type: "DEADLINE", title: "곧 마감", body: "‘학교 축제 프로그램 수요조사’가 내일 18:00에 마감돼요.", link: "/forms/1", read: true, createdAt: ago(180) },
        { id: 4, type: "SUBMITTED", title: "제출 완료", body: "‘수학 경시대회 참가 신청’ 답변이 접수됐어요.", link: null, read: true, createdAt: ago(60 * 24 * 12) },
      ];
    },
  ],
  [
    /^\/responses\/me$/,
    () => [
      { responseId: "a".repeat(64), formId: 11, formTitle: "학교 매점 신상품 투표", submittedAt: iso("2026-12-08T12:40:00+09:00"), status: "PUBLISHED", closeAt: iso("2026-12-12T18:00:00+09:00"), owner: { name: "학생회" } },
      { responseId: "b".repeat(64), formId: 12, formTitle: "수학 경시대회 참가 신청", submittedAt: iso("2026-12-09T08:15:00+09:00"), status: "PUBLISHED", closeAt: iso("2026-12-16T18:00:00+09:00"), owner: { name: "이준호" } },
      { responseId: "c".repeat(64), formId: 13, formTitle: "2학기 동아리 만족도 조사", submittedAt: iso("2026-11-20T14:05:00+09:00"), status: "CLOSED", closeAt: iso("2026-11-28T18:00:00+09:00"), owner: { name: "동아리연합회" } },
      { responseId: "d".repeat(64), formId: 14, formTitle: "학급 티셔츠 사이즈 조사", submittedAt: iso("2026-11-25T18:02:00+09:00"), status: "CLOSED", closeAt: iso("2026-11-28T18:00:00+09:00"), owner: { name: "2학년 3반" } },
    ],
  ],
  [/^\/invitations$/, () => [{ id: 9, formId: 5, formTitle: "3학년 진로 박람회 신청", invitedBy: "박서연", role: "EDITOR" }]],
  [
    /^\/forms\/\d+\/respond$/,
    () => ({
      formId: 1,
      version: 1,
      title: MOCK_FORM.title,
      description: MOCK_FORM.description,
      ...(new URLSearchParams(window.location.search).get("types") ? TYPES_SAMPLE : { sections: MOCK_FORM.sections, questions: MOCK_FORM.questions, logic: MOCK_FORM.logic }),
      respondent: { name: "김지민", studentNumber: 2307 },
      anonymity: "NAMED",
      submitted: new URLSearchParams(window.location.search).get("state") === "submitted",
      ...(application && { kind: "APPLICATION", mine: { receipt: "A1B2C3D4E5F6", submittedAt: iso("2026-12-06T10:12:00+09:00") } }),
      closeAt: iso("2026-12-25T18:00:00+09:00"),
    }),
  ],
  [
    /^\/users\/me\/discord$/,
    () => {
      const d = new URLSearchParams(window.location.search).get("discord");
      return d === "linked" ? { linked: true, linkedAt: iso("2026-12-01"), inGuild: true, dmEnabled: true } : { linked: false, linkedAt: null, inGuild: false, dmEnabled: false };
    },
  ],
  [
    /^\/forms\/\d+\/collaborators$/,
    () => [
      { id: 1, studentId: 21, name: "박서연", role: "EDITOR", status: "ACCEPTED" },
      { id: 2, studentId: 23, name: "이준호", role: "VIEWER", status: "PENDING" },
    ],
  ],
  [
    /^\/students$/,
    () => [
      { id: 21, name: "박서연", studentNumber: 2214 },
      { id: 22, name: "박서준", studentNumber: 2118 },
    ],
  ],
  [
    /^\/forms\/\d+\/responses\/me$/,
    () => ({
      responseId: "a".repeat(64),
      receipt: "A1B2C3D4E5F6",
      allowEdit: true,
      editUntil: null,
      version: 1,
      answers: [
        { questionId: 1, value: "c2" },
        { questionId: 2, value: 4 },
        { questionId: 3, value: "2026-12-11" },
        { questionId: 4, value: "GSM 사운드" },
        { questionId: 5, value: 4 },
      ],
      submittedAt: iso("2026-12-05T16:00:00+09:00"),
      updatedAt: iso("2026-12-06T09:20:00+09:00"),
      history: [{ version: 1, answers: [{ questionId: 1, value: "c1" }], submittedAt: iso("2026-12-05T16:00:00+09:00") }],
    }),
  ],
  [
    /^\/forms\/\d+\/results\/public$/,
    () => ({
      title: MOCK_FORM.title,
      totalResponses: 137,
      questions: [
        { questionId: 1, title: "참여하고 싶은 프로그램", type: "SINGLE_CHOICE", answeredCount: 137, skippedCount: 0, unansweredCount: 0, distribution: [{ value: "c1", label: "공연", count: 64 }, { value: "c2", label: "체험 부스", count: 48 }, { value: "c3", label: "스포츠", count: 25 }] },
        { questionId: 2, title: "이번 축제 준비에 얼마나 만족하나요?", type: "SCALE", answeredCount: 137, skippedCount: 0, unansweredCount: 0, distribution: [{ value: 1, count: 5 }, { value: 2, count: 12 }, { value: 3, count: 26 }, { value: 4, count: 57 }, { value: 5, count: 37 }] },
        { questionId: 4, title: "공연 팀 이름", type: "SHORT_TEXT", answeredCount: 41, skippedCount: 96, unansweredCount: 0, distribution: null },
        { questionId: 6, title: "운영하고 싶은 부스 주제", type: "LONG_TEXT", answeredCount: 3, skippedCount: 134, unansweredCount: 0, distribution: null, hidden: true },
      ],
    }),
  ],
  [/^\/forms\/\d+$/, () => MOCK_FORM],
  [/^\/forms\/\d+\/share$/, () => ({ url: "http://localhost:3000/forms/1/respond", qrCodeUrl: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 5 5'><path d='M0 0h2v2H0zM3 0h2v2H3zM0 3h2v2H0zM2 2h1v1H2zM3 3h1v1H3zM4 4h1v1H4z'/></svg>" })],
  // 6번 질문은 1번에서 "체험 부스"를 고른 사람만 본다 (분기로 건너뛴 답 표시 확인용)
  [/^\/forms\/\d+\/versions\/\d+$/, () => ({ version: 3, ...MOCK_FORM, logic: [{ sourceQuestionId: 1, operator: "EQUALS", value: "c2", action: "SHOW", targetId: 6 }] })],
  [/^\/forms\/\d+\/versions$/, () => [{ version: 1, publishedAt: iso("2026-12-04T09:00:00+09:00"), publishedBy: { id: 1, name: "김선생" }, responseCount: 137 }]],
  [
    /^\/forms\/\d+\/statistics$/,
    () => ({
      totalResponses: 137,
      todayResponses: 12,
      questions: [
        { questionId: 1, title: "참여하고 싶은 프로그램은 무엇인가요?", type: "SINGLE_CHOICE", answeredCount: 137, skippedCount: 0, unansweredCount: 0, distribution: [{ value: "c1", label: "공연", count: 64 }, { value: "c2", label: "체험 부스", count: 48 }, { value: "c3", label: "스포츠", count: 25 }] },
        { questionId: 2, title: "이번 축제 준비에 얼마나 만족하나요?", type: "SCALE", answeredCount: 137, skippedCount: 0, unansweredCount: 0, distribution: [{ value: 1, count: 5 }, { value: 2, count: 12 }, { value: 3, count: 26 }, { value: 4, count: 57 }, { value: 5, count: 37 }] },
        { questionId: 3, title: "행사에 참여할 수 있는 날짜와 시간", type: "DATE", answeredCount: 117, skippedCount: 0, unansweredCount: 20, distribution: [{ value: "2026-12-11", count: 54 }, { value: "2026-12-12", count: 36 }, { value: "2026-12-13", count: 27 }] },
        { questionId: 4, title: "공연 팀 이름", type: "SHORT_TEXT", answeredCount: 41, skippedCount: 96, unansweredCount: 0, distribution: null },
        { questionId: 5, title: "팀 인원", type: "NUMBER", answeredCount: 41, skippedCount: 96, unansweredCount: 0, distribution: [{ value: 3, count: 10 }, { value: 4, count: 20 }, { value: 5, count: 11 }] },
        { questionId: 6, title: "운영하고 싶은 부스 주제", type: "LONG_TEXT", answeredCount: 3, skippedCount: 134, unansweredCount: 0, distribution: null, hidden: true },
      ],
    }),
  ],
  [
    /^\/forms\/\d+\/responses$/,
    (url) => {
      const qid = Number(url.searchParams.get("questionId"));
      const rows = responses.map((r) => ({
        responseId: String(r.id).padStart(64, "0"),
        version: 3,
        respondent: r.respondent,
        submittedAt: r.submittedAt,
        status: r.updatedAt ? "EDITED" : "SUBMITTED",
        updatedAt: r.updatedAt ?? r.submittedAt,
        answers: Object.entries(r.answers).map(([k, v]) => ({ questionId: Number(k), value: v })),
      }));
      return qid ? rows.map((r) => ({ ...r, answers: r.answers.filter((a) => a.questionId === qid) })) : rows;
    },
    { page: 1, size: 10, totalCount: 137 },
  ],
  [
    /^\/forms\/\d+\/responses\/[^/]+$/,
    (url) => {
      const r = responses.find((x) => url.pathname.endsWith(`/${String(x.id).padStart(64, "0")}`));
      return {
        version: 3,
        history: r?.updatedAt ? [{ changedAt: r.updatedAt, version: 3, changedQuestionIds: [1] }] : [],
      };
    },
  ],
  [
    /^\/forms\/\d+\/submission-status$/,
    () => ({ targetCount: 203, submittedCount: 137, notSubmittedCount: 66, discordLinkedCount: 150, notLinkedCount: 53, rosterSyncedAt: iso("2026-12-04T09:00:00+09:00"), rosterStatus: "VERIFIED", classes: [1, 2, 3, 4, 5, 6].map((c, i) => ({ grade: 2, classNum: c, targetCount: i === 5 ? 33 : 34, submittedCount: (i === 5 ? 33 : 34) - [8, 9, 12, 11, 14, 12][i] })) }),
  ],
  [
    /^\/forms\/\d+\/non-submitters$/,
    () => notSubmitted.map((p) => ({ studentId: p.id, name: p.name, studentNumber: p.studentNumber, discordLinked: p.discordLinked, lastDmStatus: null })),
    { page: 1, size: 100, totalCount: notSubmitted.length },
  ],
  [/^\/forms\/\d+\/reminders\/preview$/, () => ({ targetCount: 203, submittedExcluded: 137, notLinked: 7, willSend: 59, messagePreview: "" })],
  [/^\/forms\/\d+\/reminder-schedule$/, () => ({ enabled: true, sendAt: iso("2026-12-10T18:00:00+09:00") })],
  [
    /^\/forms\/\d+\/reminders$/,
    () => [
      { campaignId: 3, type: "MANUAL", status: "DONE", createdAt: iso("2026-12-10T10:30:00+09:00"), sent: 57, failed: 2, skipped: 0, notLinked: 7 },
      { campaignId: 2, type: "MANUAL", status: "DONE", createdAt: iso("2026-12-04T18:00:00+09:00"), sent: 56, failed: 3, skipped: 0, notLinked: 7 },
      { campaignId: 1, type: "AUTO", status: "DONE", createdAt: iso("2026-12-02T09:00:00+09:00"), sent: 81, failed: 2, skipped: 0, notLinked: 9 },
    ],
    { page: 1, size: 10, totalCount: 3 },
  ],
];

if (typeof window !== "undefined" && process.env.NODE_ENV !== "production" && !(window as { __mockApi?: boolean }).__mockApi) {
  (window as { __mockApi?: boolean }).__mockApi = true;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, window.location.origin);
    if (!url.pathname.startsWith("/api/v1/")) return realFetch(input, init);
    const path = url.pathname.slice("/api/v1".length);
    const method = init?.method ?? "GET";
    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ETag: '"1"' } });
    if (method === "DELETE" && /^\/forms\/\d+\/questions\/\d+$/.test(path)) return new Response(null, { status: 204, headers: { ETag: '"1"' } });
    if (method === "POST" && /^\/forms\/\d+\/responses$/.test(path)) {
      return json({ data: { responseId: "mock", submittedAt: new Date().toISOString(), receipt: "A1B2C3D4E5F6" } }, 201);
    }
    if (/^\/forms\/\d+\/results\/public$/.test(path) && new URLSearchParams(window.location.search).get("state") === "locked") {
      return json({ error: { code: "RESULT_NOT_PUBLIC", message: "공개된 결과가 아닙니다" } }, 403);
    }
    // /respond?state=closed 처럼 서버가 돌려주는 실패를 흉내 낸다
    const failure = { notfound: [404, "NOT_FOUND"], closed: [410, "FORM_CLOSED"], notopen: [423, "FORM_NOT_OPEN"], forbidden: [403, "NOT_ELIGIBLE"] }[new URLSearchParams(window.location.search).get("state") ?? ""];
    if (failure && /^\/forms\/\d+\/respond$/.test(path)) return json({ error: { code: failure[1], message: "mock" } }, failure[0] as number);
    if (method === "DELETE" && /^\/forms\/\d+$/.test(path)) return new Response(null, { status: 204 });
    if (method === "DELETE" && path === "/users/me/discord") return new Response(null, { status: 204 });
    if (method === "POST" && /^\/forms\/\d+\/collaborators$/.test(path)) return json({ data: { id: 3 } }, 201);
    if (method === "DELETE" && /^\/forms\/\d+\/collaborators\/\d+$/.test(path)) return new Response(null, { status: 204 });
    if (method === "DELETE" && /^\/forms\/\d+\/responses\/me$/.test(path)) return new Response(null, { status: 204 });
    if (method === "PUT" && /^\/forms\/\d+\/responses\/me$/.test(path)) return json({ data: { submittedAt: new Date().toISOString() } });
    // 선택지 정원: ?seats=1 이면 공연 30명(12명 확정), 체험 부스 20명(가득 참, 대기 3명). ?seats=mine 이면 내가 체험 부스 대기 2번째
    if (method === "PUT" && /^\/forms\/\d+\/options\/[^/]+\/capacity$/.test(path)) {
      const body = JSON.parse(String(init?.body ?? "{}")) as { capacity: number; waitlist: boolean };
      mockWaitlist = body.waitlist;
      return json({ data: { optionId: path.split("/")[3], capacity: body.capacity, waitlist: body.waitlist, taken: 0, waiting: 0 } });
    }
        if (method === "POST" && /^\/forms\/\d+\/reports$/.test(path)) return new Response(null, { status: 204 });
    if (method === "POST" && /^\/forms\/\d+\/cover$/.test(path)) {
      const file = init?.body instanceof FormData ? (init.body.get("file") as File | null) : null;
      return json({ data: { fileId: "00000000-0000-4000-8000-000000000002", url: file ? URL.createObjectURL(file) : "" } }, 201);
    }
    if (method === "POST" && /^\/templates\/\d+\/forms$/.test(path)) return json({ data: { id: 99 } }, 201);
    if (method === "GET" && path === "/templates")
      return json({ data: [{ id: 1, name: "학교 축제 프로그램 수요조사", createdAt: "2026-12-03T10:00:00+09:00" }] });
    if (method === "POST" && /^\/forms\/\d+\/(duplicate)$/.test(path)) return json({ data: { id: 99 } }, 201);
    if (method === "POST" && /^\/forms\/\d+\/template$/.test(path)) return json({ data: { templateId: 5 } }, 201);
    if (method === "POST" && /^\/forms\/\d+\/exports$/.test(path)) return json({ data: { exportId: "00000000-0000-4000-8000-000000000000", status: "PENDING" } }, 201);
    if (method === "POST" && /^\/forms\/\d+\/reminders$/.test(path)) return json({ data: { campaignId: 4, status: "QUEUED", willSend: 59 } }, 202);
    if (method === "PUT" && /^\/forms\/\d+\/reminder-schedule$/.test(path)) return json({ data: { enabled: true, sendAt: null } });
    // 복제(폼·섹션·질문 만들기)와 템플릿 저장은 성공한 것처럼 답한다
    if (method === "POST" && /^\/forms$/.test(path)) return json({ data: { id: 99 } }, 201);
    if (method !== "GET") return json({ error: { code: "MOCK", message: "목업 화면에서는 저장되지 않아요" } }, 400);
    const route = routes.find(([re]) => re.test(path));
    if (!route) return json({ error: { code: "NOT_FOUND", message: `목업에 없는 API: ${path}` } }, 404);
    const result = route[1](url) as { __page?: unknown; __meta?: unknown };
    // 목록 API는 page·meta를 직접 정해서 돌려줄 수 있다
    if (result && typeof result === "object" && "__page" in result) return json({ data: result.__page, meta: result.__meta });
    return json({ data: result, meta: route[2] });
  };
}
