"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiRaw } from "./api";
import type { AnswerValue } from "./answers";
import type { PageMeta } from "./forms";

/**
 * 결과 API.
 * 서버에 아직 결과·제출 현황·알림 API가 없어서 아래 계약은 프론트가 가정한 것이다.
 * 서버가 정해지면 이 파일만 고치면 된다.
 *
 *   GET   /forms/:id/results/summary?grade&classNum → ResultSummary
 *   GET   /forms/:id/responses?page&size&q&grade&classNum&status&sort
 *                                             → ResponseRow[] + meta (개별 응답)
 *         q: 이름·학번 검색, status: SUBMITTED | EDITED, sort: submittedAt | -submittedAt
 *   GET   /forms/:id/responses/export         → CSV 파일 (링크로 내려받는다)
 *   GET   /forms/:id/submissions              → Submissions
 *   POST  /forms/:id/notifications            → { sent, failed, excluded } (미제출자에게 Discord DM)
 *   PATCH /forms/:id/notifications/auto       → body { enabled }
 */
export type QuestionSummary = {
  questionId: number;
  /** 이 질문에 답한 사람 수 */
  answered: number;
  /** 선택형·배율: 선택지(또는 값)별 응답 수 */
  choices?: { id: string; label: string; count: number }[];
  /** 숫자·배율: 평균 */
  average?: number;
  /** 글 응답: 최근 답변 */
  texts?: string[];
};

export type ResultSummary = {
  responseCount: number;
  /** 오늘 새로 들어온 응답 수 */
  todayCount?: number;
  /** 응답 대상 인원. 모르면 null */
  targetCount: number | null;
  /** 신청 폼에서만: 접수와 취소 수 */
  applicationCounts?: { active: number; cancelled: number };
  questions: QuestionSummary[];
};

export type ResponseRow = {
  id: number;
  submittedAt: string;
  /** 제출 뒤 고쳤으면 마지막으로 고친 시각 */
  updatedAt?: string | null;
  /** 신청 폼에서만: 접수됨 / 취소됨. 서버가 안 주면 접수됨으로 본다 */
  status?: "SUBMITTED" | "CANCELLED";
  /** 익명 폼이면 null */
  respondent: { name: string; studentNumber: number } | null;
  answers: Record<string, AnswerValue>;
};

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
  notification: {
    /** 지금 DM을 보낼 수 있는 인원 (Discord 연동한 미제출자) */
    sendable: number;
    auto: { enabled: boolean; scheduledAt: string | null };
    history: NotificationRecord[];
  };
};

/**
 * 대상 명단 새로 불러오기 (피그마 V3). 서버에 아직 없는 API다.
 * POST /forms/:id/roster/refresh 를 가정하고 호출하며, 끝나면 결과 쿼리를 모두 다시 받는다.
 */
export const useRefreshRoster = (formId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<unknown>(`/forms/${formId}/roster/refresh`, { method: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["results", formId] }),
  });
};

export type SummaryFilter = { grade?: number; classNum?: number };

export const useResultSummary = (formId: number, filter: SummaryFilter = {}) =>
  useQuery({
    queryKey: ["results", formId, "summary", filter],
    queryFn: () => api<ResultSummary>(`/forms/${formId}/results/summary`, { query: filter }),
    placeholderData: (prev) => prev,
    retry: false,
  });

export type ResponseFilter = {
  q?: string;
  grade?: number;
  classNum?: number;
  status?: "SUBMITTED" | "EDITED" | "CANCELLED";
  sort?: "submittedAt" | "-submittedAt";
};

export const useResponses = (formId: number, page: number, size = 20, filter: ResponseFilter = {}) =>
  useQuery({
    queryKey: ["results", formId, "responses", page, size, filter],
    queryFn: async () => {
      const { data, meta } = await apiRaw<ResponseRow[], PageMeta>(`/forms/${formId}/responses`, {
        query: { page, size, ...filter },
      });
      return { items: data, meta: meta ?? { page, size, totalCount: data.length } };
    },
    retry: false,
    placeholderData: (prev) => prev,
  });

export const useSubmissions = (formId: number) =>
  useQuery({
    queryKey: ["results", formId, "submissions"],
    queryFn: () => api<Submissions>(`/forms/${formId}/submissions`),
    retry: false,
  });

export function useSendNotification(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ sent: number; failed: number; excluded: number }>(`/forms/${formId}/notifications`, { method: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["results", formId, "submissions"] }),
  });
}

export function useAutoNotification(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) => api<void>(`/forms/${formId}/notifications/auto`, { method: "PATCH", body: { enabled } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["results", formId, "submissions"] }),
  });
}

export const exportUrl = (formId: number) => `/api/v1/forms/${formId}/responses/export`;
