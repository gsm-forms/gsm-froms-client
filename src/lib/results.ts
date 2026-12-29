"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiRaw, ApiError } from "./api";
import type { AnswerValue } from "./answers";
import { fetchForm, formQueryKey } from "./editor";
import type { Question } from "./form-types";
import type { PageMeta } from "./forms";

/**
 * 결과 API. 서버 응답을 화면이 쓰는 모양으로 바꿔 주는 층이다.
 *
 *   GET  /forms/:id/statistics                  → 질문별 분포와 오늘 응답 수 (요약 탭)
 *   GET  /forms/:id/responses                   → 개별 응답. 검색은 keyword, 정렬은 sort, 필터는 grade·classNum·status (생략하면 취소 제외)
 *   GET  /forms/:id/responses/:responseId       → 제출 당시 질문과 변경 기록
 *   GET  /forms/:id/submission-status           → 대상·제출·미제출 수와 반별 인원
 *   GET  /forms/:id/non-submitters              → 미제출자 명단 (페이지)
 *   GET  /forms/:id/reminders/preview           → 지금 보내면 몇 명에게 가는지
 *   POST /forms/:id/reminders                   → 미제출 알림 보내기 (Idempotency-Key, { confirm: true })
 *   GET  /forms/:id/reminders                   → 보낸 기록 (캠페인)
 *   GET·PUT /forms/:id/reminder-schedule        → 자동 알림 예약
 *   POST /forms/:id/exports → GET …/:exportId → GET …/:exportId/file   내보내기
 *
 * 서버가 주지 않는 것: 요약(통계)의 학년·반 필터.
 */
export type QuestionSummary = {
  questionId: number;
  /** 이 질문에 답한 사람 수 */
  answered: number;
  /** 선택형·배율: 선택지(또는 값)별 응답 수 */
  choices?: Choice[];
  /** 숫자·배율: 평균. 숨긴 값이 있으면 틀린 평균이 되므로 없다 */
  average?: number;
  /** 글 응답: 답변 */
  texts?: string[];
  /** 응답이 적거나 볼 권한이 없어서 서버가 집계를 숨겼다 */
  hidden?: boolean;
};

export type Choice = {
  id: string;
  label: string;
  /** 5명 미만이라 서버가 숨긴 칸은 null */
  count: number | null;
  /** 순위 질문: 평균 순위 */
  averageRank?: number | null;
  /** 표 질문: 행과 선택지 */
  row?: { id: string; label: string };
  option?: { id: string; label: string };
};

export type ResultSummary = {
  responseCount: number;
  /** 오늘 새로 들어온 응답 수. 옛 서버는 주지 않는다 */
  todayCount?: number;
  /** 응답 대상 인원. 요약 API에는 없어서 제출 현황에서 가져온다 */
  targetCount: number | null;
  questions: QuestionSummary[];
};

export type ResponseRow = {
  id: string;
  submittedAt: string;
  /** 제출 뒤 고쳤으면 마지막으로 고친 시각 */
  updatedAt?: string | null;
  status?: ResponseStatus;
  /** 익명 폼이면 null */
  respondent: { name: string; studentNumber: number } | null;
  answers: Record<string, AnswerValue>;
};

export type ResponseStatus = "SUBMITTED" | "EDITED" | "CANCELED";

export type ResponseDetailData = {
  /** 답한 게시 버전. 취소한 응답은 null */
  version: number | null;
  questions?: Question[];
  /** 수정할 때마다의 기록 (오래된 것부터). 옛 서버는 주지 않는다 */
  history?: { changedAt: string; version: number; changedQuestionIds: number[] }[];
};

export type ClassCount = { grade: number; classNum: number; targetCount: number; /** 익명 폼은 null */ submittedCount: number | null };

export type NotSubmitted = {
  id: number;
  name: string;
  studentNumber: number;
  grade: number;
  classNum: number;
  discordLinked: boolean;
};

export type NotificationRecord = { id: number; sentAt: string; sent: number; failed: number; excluded: number };

export type Submissions = {
  roster: { confirmedAt: string | null; count: number };
  submittedCount: number;
  targetCount: number;
  notSubmitted: NotSubmitted[];
  /** 반별 인원. 옛 서버면 비어 있다 */
  classes: ClassCount[];
  /** 미제출 인원 (명단을 못 받는 익명 폼에서도 숫자는 안다) */
  notSubmittedCount: number;
  notification: {
    /** 지금 DM을 보낼 수 있는 인원 (Discord 연동한 미제출자) */
    sendable: number;
    auto: { enabled: boolean; scheduledAt: string | null };
    history: NotificationRecord[];
  };
};

// ---- 서버 응답 모양 ----

type RawDistribution =
  | null
  | { value: string | number; label?: string; count: number | null; averageRank?: number | null; rowId?: string; rowLabel?: string }[];

export type RawStatistics = {
  totalResponses: number;
  todayResponses?: number;
  questions: {
    questionId: number;
    title: string;
    type: string;
    answeredCount: number | null;
    distribution: RawDistribution;
    hidden?: boolean;
  }[];
};

type RawResponseRow = {
  responseId: string;
  submittedAt: string;
  updatedAt?: string | null;
  status?: ResponseStatus;
  respondent?: { name: string; studentNumber: number } | null;
  answers: { questionId: number; value: AnswerValue }[];
};

type RawStatus = {
  targetCount: number;
  submittedCount: number;
  notSubmittedCount: number;
  discordLinkedCount: number;
  rosterSyncedAt: string | null;
  rosterStatus: string;
  classes?: { grade: number | null; classNum: number | null; targetCount: number; submittedCount: number | null }[];
};

type RawNonSubmitter = { studentId: number; name: string; studentNumber: number; discordLinked: boolean; lastDmStatus: string | null };

type RawCampaign = { campaignId: number; createdAt: string; sent: number; failed: number; skipped: number; notLinked: number };

const TEXT_TYPES = new Set(["SHORT_TEXT", "LONG_TEXT"]);
/** 서버는 한 번에 100개까지 준다 */
const PAGE_MAX = 100;

const monthDay = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" });

/** 분포 한 칸의 이름. 날짜는 "12월 11일"로, 나머지는 서버가 준 이름이나 값 그대로 */
function cellLabel(type: string, c: { value: string | number; label?: string; rowLabel?: string }): string {
  const base = c.label ?? (type === "DATE" ? monthDay.format(new Date(`${c.value}T00:00:00`)) : String(c.value));
  return c.rowLabel ? `${c.rowLabel} · ${base}` : base;
}

export function toQuestionSummary(q: RawStatistics["questions"][number], texts?: string[]): QuestionSummary {
  const cells = q.distribution ?? [];
  const choices: Choice[] = cells.map((c) => ({
    id: `${c.rowId ? `${c.rowId}:` : ""}${c.value}`,
    label: cellLabel(q.type, c),
    count: c.count,
    ...(c.averageRank !== undefined && { averageRank: c.averageRank }),
    ...(c.rowId && { row: { id: c.rowId, label: c.rowLabel ?? c.rowId }, option: { id: String(c.value), label: c.label ?? String(c.value) } }),
  }));
  const total = cells.reduce((n, c) => n + (c.count ?? 0), 0);
  const average =
    (q.type === "SCALE" || q.type === "NUMBER") && total > 0 && total >= (q.answeredCount ?? 0)
      ? cells.reduce((sum, c) => sum + Number(c.value) * (c.count ?? 0), 0) / total
      : undefined;
  return {
    questionId: q.questionId,
    answered: q.answeredCount ?? 0,
    ...(choices.length > 0 && { choices }),
    ...(average !== undefined && { average }),
    ...(texts && texts.length > 0 && { texts }),
    ...(q.hidden && { hidden: true }),
  };
}

const toRow = (r: RawResponseRow): ResponseRow => ({
  id: r.responseId,
  submittedAt: r.submittedAt,
  status: r.status,
  // 서버는 고친 적이 없어도 updatedAt에 제출 시각을 넣어 준다
  updatedAt: r.status === "EDITED" ? r.updatedAt : null,
  respondent: r.respondent ?? null,
  answers: Object.fromEntries(r.answers.map((a) => [String(a.questionId), a.value])),
});

export type SummaryFilter = { grade?: number; classNum?: number };

/** 글 답변은 통계에 없어서 응답 목록에서 그 질문 답만 가져온다 (결과를 읽을 수 있는 사람만) */
async function textAnswers(formId: number, questionId: number): Promise<string[]> {
  const { data } = await apiRaw<RawResponseRow[], PageMeta>(`/forms/${formId}/responses`, {
    query: { questionId, columns: String(questionId), size: PAGE_MAX, sort: "submittedAt,desc" },
  });
  return data.flatMap((r) => r.answers.map((a) => a.value)).filter((v): v is string => typeof v === "string" && v.trim() !== "");
}

/** 서버 통계에는 학년·반 필터가 없어서 filter는 받지만 쓰지 않는다 */
export const useResultSummary = (formId: number, filter: SummaryFilter = {}) =>
  useQuery({
    queryKey: ["results", formId, "summary", filter],
    queryFn: async (): Promise<ResultSummary> => {
      const stats = await api<RawStatistics>(`/forms/${formId}/statistics`);
      const questions = await Promise.all(
        stats.questions.map(async (q) => {
          const readable = TEXT_TYPES.has(q.type) && !q.hidden && (q.answeredCount ?? 0) > 0;
          const texts = readable ? await textAnswers(formId, q.questionId).catch(() => undefined) : undefined;
          return toQuestionSummary(q, texts);
        }),
      );
      return { responseCount: stats.totalResponses, todayCount: stats.todayResponses, targetCount: null, questions };
    },
    placeholderData: (prev) => prev,
    retry: false,
  });

/** 편집기 응답 탭 옆 숫자용. 통계만 받아서 가볍다. 초안은 응답이 없으니 부르지 않는다 */
export const useResponseCount = (formId: number, enabled: boolean) =>
  useQuery({
    queryKey: ["results", formId, "count"],
    queryFn: async () => (await api<RawStatistics>(`/forms/${formId}/statistics`)).totalResponses,
    enabled,
    retry: false,
  });

export type ResponseFilter = {
  /** 이름 또는 학번 검색어 */
  q?: string;
  sort?: "submittedAt" | "-submittedAt";
  /** 학년·반은 실명 폼에서만 쓸 수 있다 */
  grade?: number;
  classNum?: number;
  status?: ResponseStatus;
};

export const useResponses = (formId: number, page: number, size = 20, filter: ResponseFilter = {}) =>
  useQuery({
    queryKey: ["results", formId, "responses", page, size, filter],
    queryFn: async () => {
      const { data, meta } = await apiRaw<RawResponseRow[], PageMeta>(`/forms/${formId}/responses`, {
        query: { page, size, keyword: filter.q, grade: filter.grade, classNum: filter.classNum, status: filter.status, sort: filter.sort === "-submittedAt" ? "submittedAt,desc" : "submittedAt,asc" },
      });
      return { items: data.map(toRow), meta: meta ?? { page, size, totalCount: data.length } };
    },
    retry: false,
    placeholderData: (prev) => prev,
  });

export const useResponseDetail = (formId: number, responseId: string | undefined) =>
  useQuery({
    queryKey: ["results", formId, "response", responseId],
    queryFn: () => api<ResponseDetailData>(`/forms/${formId}/responses/${responseId}`),
    enabled: !!responseId,
    retry: false,
  });

/** 신청 명단의 "취소 N명". 취소한 것만 물어서 총 개수를 쓴다 */
export const useCanceledCount = (formId: number, enabled: boolean) =>
  useQuery({
    queryKey: ["results", formId, "canceled-count"],
    queryFn: async () => (await apiRaw<RawResponseRow[], PageMeta>(`/forms/${formId}/responses`, { query: { status: "CANCELED", size: 1 } })).meta?.totalCount ?? 0,
    enabled,
    retry: false,
  });

async function allNonSubmitters(formId: number): Promise<RawNonSubmitter[]> {
  const out: RawNonSubmitter[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, meta } = await apiRaw<RawNonSubmitter[], PageMeta>(`/forms/${formId}/non-submitters`, { query: { page, size: PAGE_MAX } });
    out.push(...data);
    if (out.length >= (meta?.totalCount ?? data.length) || data.length === 0) break;
  }
  return out;
}

/** 익명 폼이면 서버가 명단을 주지 않는다. 그때는 숫자만 쓴다 */
const withoutList = (e: unknown) => {
  if (e instanceof ApiError && (e.status === 403 || e.status === 409)) return [] as RawNonSubmitter[];
  throw e;
};

export const useSubmissions = (formId: number) => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["results", formId, "submissions"],
    queryFn: async (): Promise<Submissions> => {
      const status = await api<RawStatus>(`/forms/${formId}/submission-status`);
      // 초안은 알림을 보낼 수 없어 서버가 409를 준다
      const loaded = await queryClient.ensureQueryData({ queryKey: formQueryKey(formId), queryFn: () => fetchForm(formId) }).catch(() => null);
      const draft = loaded?.form.status === "DRAFT";
      const [people, preview, schedule, history] = await Promise.all([
        allNonSubmitters(formId).catch(withoutList),
        // 마감됐거나 열리기 전이면 서버가 거절한다. 그때는 보낼 수 있는 사람이 없는 것으로 본다
        draft ? { willSend: 0 } : api<{ willSend: number }>(`/forms/${formId}/reminders/preview`).catch(() => ({ willSend: 0 })),
        api<{ enabled: boolean; sendAt: string | null }>(`/forms/${formId}/reminder-schedule`).catch(() => ({ enabled: false, sendAt: null })),
        apiRaw<RawCampaign[], PageMeta>(`/forms/${formId}/reminders`, { query: { size: 10 } })
          .then((r) => r.data)
          .catch(() => [] as RawCampaign[]),
      ]);
      return {
        roster: { confirmedAt: status.rosterStatus === "VERIFIED" ? status.rosterSyncedAt : null, count: status.targetCount },
        submittedCount: status.submittedCount,
        targetCount: status.targetCount,
        notSubmittedCount: status.notSubmittedCount,
        classes: (status.classes ?? []).filter((c): c is ClassCount => c.grade !== null && c.classNum !== null),
        notSubmitted: people.map((p) => ({
          id: p.studentId,
          name: p.name,
          studentNumber: p.studentNumber,
          grade: Math.floor(p.studentNumber / 1000),
          classNum: Math.floor(p.studentNumber / 100) % 10,
          discordLinked: p.discordLinked,
        })),
        notification: {
          sendable: preview.willSend,
          auto: { enabled: schedule.enabled, scheduledAt: schedule.sendAt },
          history: history.map((c) => ({ id: c.campaignId, sentAt: c.createdAt, sent: c.sent, failed: c.failed, excluded: c.skipped + c.notLinked })),
        },
      };
    },
    retry: false,
  });
};

/** 미제출자에게 알림 DM을 보낸다. 서버가 줄을 세워 두고 보내서 "몇 명에게 보낸다"만 알려 준다 */
export function useSendNotification(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<{ campaignId: number; willSend: number }>(`/forms/${formId}/reminders`, {
        method: "POST",
        body: { confirm: true },
        // 같은 요청을 두 번 보내도 한 번만 처리하도록 서버가 요구한다
        headers: { "Idempotency-Key": crypto.randomUUID() },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["results", formId, "submissions"] }),
  });
}

/** 자동 알림 예약을 켜고 끈다. 켤 때는 보낼 시각이 필요해서 서버가 제안한 시각을 그대로 쓴다 */
export function useAutoNotification(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (enabled: boolean) => {
      const cur = await api<{ enabled: boolean; sendAt: string | null }>(`/forms/${formId}/reminder-schedule`);
      return api<unknown>(`/forms/${formId}/reminder-schedule`, {
        method: "PUT",
        body: { enabled, ...(cur.sendAt && { sendAt: cur.sendAt }) },
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["results", formId, "submissions"] }),
  });
}

/** 내보내기: 요청을 만들고, 준비되면 받을 주소를 돌려준다 */
export async function requestExport(formId: number, format: "CSV" | "XLSX" = "CSV"): Promise<string> {
  const { exportId } = await api<{ exportId: string }>(`/forms/${formId}/exports`, { method: "POST", body: { format } });
  for (let i = 0; i < 30; i++) {
    const s = await api<{ status: string }>(`/forms/${formId}/exports/${exportId}`);
    if (s.status === "READY") return `/api/v1/forms/${formId}/exports/${exportId}/file`;
    if (s.status === "FAILED") throw new Error("내보내기를 만들지 못했어요");
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("내보내기가 오래 걸려요. 잠시 뒤에 다시 해 주세요");
}
