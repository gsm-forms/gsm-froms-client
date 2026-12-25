import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AnswerValue } from "./answers";
import { api } from "./api";
import type { LogicRule, Question, Section } from "./form-types";
import type { RespondForm } from "./respond";

/**
 * 내 제출 보기·수정·취소 (피그마 R6, O3).
 * 서버 API:
 *   GET    /forms/:id/responses/me → { responseId, version, answers, submittedAt, updatedAt, history } (제출한 적 없으면 404)
 *   PUT    /forms/:id/responses/me   body { answers: [{ questionId, value }] }
 *   DELETE /forms/:id/responses/me → 204 (신청 폼은 취소: 기록은 남고 status가 CANCELLED가 되며, 마감 전에는 POST /forms/:id/responses로 다시 신청할 수 있다)
 */
export type MySubmission = {
  formId: number;
  title: string;
  /** 신청 폼이면 접수 번호·접수/취소 상태가 붙는다. 서버가 안 주면 설문 */
  kind?: "SURVEY" | "APPLICATION";
  receiptNumber?: number;
  status?: "SUBMITTED" | "CANCELLED";
  cancelledAt?: string | null;
  version: number;
  submittedAt: string;
  /** 수정할 수 있는 마지막 시각. 수정을 막은 폼이면 null이고 canEdit도 false */
  editableUntil: string | null;
  canEdit: boolean;
  /** 마감 뒤 결과를 공개하는 폼이고 공개돼 있으면 true */
  resultsPublic: boolean;
  sections: Section[];
  questions: Question[];
  logic: LogicRule[];
  answers: Record<string, AnswerValue>;
  history: { at: string; summary: string }[];
};

type RawMine = {
  responseId: string;
  version: number;
  answers: { questionId: number; value: AnswerValue }[];
  submittedAt: string;
  updatedAt: string;
  history: { version: number; answers: unknown[]; submittedAt: string }[];
};

/**
 * 서버에는 "내 응답"과 "폼 내용"이 따로 있어서 둘을 합쳐 화면용 모양으로 만든다.
 * 서버가 응답자에게 알려 주지 않는 것: 수정 허용 여부·수정 기한(allowEdit, editUntil), 신청 폼 접수 번호.
 * 그래서 마감 전이면 수정할 수 있다고 보고, 막혀 있으면 수정 요청이 서버 오류 메시지로 거절된다.
 */
export function useMySubmission(formId: number, enabled = true) {
  return useQuery({
    queryKey: ["my-submission", formId],
    queryFn: async (): Promise<MySubmission> => {
      const [mine, form, resultsPublic] = await Promise.all([
        api<RawMine>(`/forms/${formId}/responses/me`),
        api<RespondForm>(`/forms/${formId}/respond`),
        api<unknown>(`/forms/${formId}/results/public`).then(
          () => true,
          () => false,
        ),
      ]);
      const open = !form.closeAt || new Date(form.closeAt).getTime() > Date.now();
      return {
        formId,
        title: form.title,
        version: mine.version,
        submittedAt: mine.submittedAt,
        editableUntil: form.closeAt,
        canEdit: open,
        resultsPublic,
        sections: form.sections,
        questions: form.questions,
        logic: form.logic,
        answers: Object.fromEntries(mine.answers.map((a) => [a.questionId, a.value])),
        history: [...mine.history]
          .reverse()
          .map((h) => ({ at: h.submittedAt, summary: `이전에 낸 답변 (버전 ${h.version}, 답변 ${h.answers.length}개)` })),
      };
    },
    enabled,
    retry: false,
  });
}

export function useUpdateSubmission(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answers: Record<string, AnswerValue>) =>
      api<{ submittedAt?: string }>(`/forms/${formId}/responses/me`, {
        method: "PUT",
        body: { answers: Object.entries(answers).map(([questionId, value]) => ({ questionId: Number(questionId), value })) },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-submission", formId], refetchType: "none" }),
  });
}

export function useCancelSubmission(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>(`/forms/${formId}/responses/me`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["my-submission", formId] });
      return queryClient.invalidateQueries({ queryKey: ["respond", formId] });
    },
  });
}
