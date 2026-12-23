"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { ME_KEY, type IneligibleReason, type Profile } from "./auth";
import type { AnswerValue } from "./answers";
import type { Anonymity, LogicRule, Question, Section } from "./form-types";

/**
 * 응답자 API.
 * 서버에 아직 응답 API가 없어서 아래 계약은 프론트가 가정한 것이다.
 * 서버가 정해지면 이 파일만 고치면 된다.
 *
 *   GET  /forms/:id/respond   → RespondForm (응답할 수 있는 사람에게만, 게시된 최신 버전)
 *   POST /forms/:id/responses → body { answers: { [questionId]: AnswerValue } }, 201
 *     실패: 403 응답 대상 아님, 409 이미 응답함 / 마감됨
 */
export type RespondForm = {
  id: number;
  title: string;
  description: string | null;
  sections: Section[];
  questions: Question[];
  logic: LogicRule[];
  anonymity: Anonymity;
  allowEdit: boolean;
  /** 이미 낸 응답의 제출 시각. 없으면 null */
  submittedAt: string | null;
};

export const INELIGIBLE_MESSAGE: Record<IneligibleReason, string> = {
  NOT_STUDENT: "학생 계정만 응답할 수 있어요",
  WITHDRAWN: "자퇴 처리된 계정이라 응답할 수 없어요",
  GRADUATED: "졸업한 계정이라 응답할 수 없어요",
  PENDING: "DataGSM 계정 승인을 기다리는 중이에요",
  MISSING_STUDENT_INFO: "DataGSM에 학년·반·번호 정보가 없어요. 정보를 채운 뒤 새로 불러와 주세요",
};

export function useRespondForm(formId: number, enabled: boolean) {
  return useQuery({
    queryKey: ["respond", formId],
    queryFn: () => api<RespondForm>(`/forms/${formId}/respond`),
    enabled,
    retry: false,
    staleTime: Infinity,
  });
}

export function useSubmitResponse(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answers: Record<string, AnswerValue>) =>
      api<void>(`/forms/${formId}/responses`, { method: "POST", body: { answers } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["respond", formId] }),
  });
}

/** DataGSM에서 내 정보를 다시 받아 온다 (POST /users/me/refresh) */
export function useRefreshProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<Profile>("/users/me/refresh", { method: "POST" }),
    onSuccess: (profile) => queryClient.setQueryData(ME_KEY, profile),
  });
}
