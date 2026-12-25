"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { ME_KEY, type IneligibleReason, type Profile } from "./auth";
import type { AnswerValue } from "./answers";
import type { Anonymity, LogicRule, Question, Section } from "./form-types";

/**
 * 응답자 API (서버 responses.controller 기준).
 *
 *   GET  /forms/:id/respond   → RespondForm. 게시된 최신 버전의 내용과 내 정보
 *     실패: 404 없는 폼(게시한 적 없는 폼 포함), 410 FORM_CLOSED 마감, 423 FORM_NOT_OPEN 아직 안 받음(예약·일시정지),
 *           403 NOT_ELIGIBLE 응답 대상 아님
 *   POST /forms/:id/responses → 헤더 Idempotency-Key(UUID), body { version, answers: [{ questionId, value }] }
 *     → { responseId, submittedAt, receipt }. 실패: 409 ALREADY_SUBMITTED 이미 제출, 410·423·403은 위와 같다
 */
export type RespondForm = {
  formId: number;
  /** 응답이 가리키는 게시 버전. 제출할 때 그대로 보낸다 */
  version: number;
  title: string;
  /** 표지 이미지 주소. 서버가 아직 안 주면 비어 있다 */
  coverUrl?: string | null;
  /** 서버가 게시할 때 담아 두는 표지. 응답 화면은 이쪽을 쓴다 */
  cover?: { fileId: string; url: string } | null;
  description: string | null;
  /** 설문(기본) 또는 신청. 서버가 안 주면 설문 */
  kind?: "SURVEY" | "APPLICATION";
  /** 신청 폼에서 이미 접수한 내 신청 (접수 번호와 시각). 취소한 신청은 비어 있다 */
  mine?: { receiptNumber: number; submittedAt: string } | null;
  sections: Section[];
  questions: Question[];
  logic: LogicRule[];
  respondent: { name: string | null; studentNumber: number | null };
  anonymity: Anonymity;
  /** 이미 제출했는지. 서버는 한 사람이 한 번만 제출하게 한다 */
  submitted: boolean;
  closeAt: string | null;
};

export type SubmitReceipt = {
  responseId: string;
  submittedAt: string;
  receipt: string;
  /** 신청 폼에서만: 접수 번호와 고치거나 취소할 수 있는 마지막 시각 */
  receiptNumber?: number;
  editableUntil?: string | null;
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

export function useSubmitResponse(formId: number, version: number) {
  const queryClient = useQueryClient();
  return useMutation({
    // 키는 제출할 때마다 새로 만든다. 같은 키로 다른 내용을 보내면 서버가 409로 막는다
    mutationFn: (answers: Record<string, AnswerValue>) =>
      api<SubmitReceipt>(`/forms/${formId}/responses`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: { version, answers: Object.entries(answers).map(([questionId, value]) => ({ questionId: Number(questionId), value })) },
      }),
    // 지금 보는 화면은 다시 받지 않는다(제출 완료 화면이 사라진다). 다음에 열 때 "이미 제출함"을 알 수 있게 오래된 것으로만 표시한다
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["respond", formId], refetchType: "none" }),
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
