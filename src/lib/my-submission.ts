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
  /** 질문 내용을 못 불러와서 질문 번호로만 보여 주는 중이다 (마감된 폼은 응답자에게 내용을 주지 않는다) */
  contentMissing?: boolean;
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
type Content = Pick<MySubmission, "title" | "sections" | "questions" | "logic" | "editableUntil" | "canEdit" | "contentMissing">;

/** 값을 글로 바꾼다. 질문 내용을 모를 때 답을 그대로 보여 주려고 쓴다 */
const plain = (v: AnswerValue): string =>
  Array.isArray(v) ? v.join(", ") : typeof v === "object" && v !== null ? Object.entries(v).map(([k, x]) => `${k}: ${x}`).join(", ") : String(v);

/**
 * 질문 내용을 가져온다. 응답 화면(/respond)은 마감되면 410이라, 만든 사람·편집자·결과 관리자면 게시 버전으로 대신 읽는다.
 * 둘 다 안 되면 질문 번호로 답만 보여 준다.
 */
async function loadContent(formId: number, mine: RawMine): Promise<Content> {
  try {
    const form = await api<RespondForm>(`/forms/${formId}/respond`);
    const open = !form.closeAt || new Date(form.closeAt).getTime() > Date.now();
    return { title: form.title, sections: form.sections, questions: form.questions, logic: form.logic, editableUntil: form.closeAt, canEdit: open };
  } catch {
    // 아래로 넘어간다
  }
  try {
    const v = await api<{ title: string; sections: Section[]; questions: Question[]; logic: LogicRule[] }>(`/forms/${formId}/versions/${mine.version}`);
    return { title: v.title, sections: v.sections, questions: v.questions, logic: v.logic, editableUntil: null, canEdit: false };
  } catch {
    // 아래로 넘어간다
  }
  const list = await api<{ formId: number; formTitle: string }[]>("/responses/me", { query: { size: 100 } }).catch(() => []);
  return {
    title: list.find((r) => r.formId === formId)?.formTitle ?? "내 제출",
    sections: [{ id: 0, title: "", description: null, order: 0 }],
    questions: mine.answers.map((a, i) => ({
      id: a.questionId,
      sectionId: 0,
      type: "SHORT_TEXT" as const,
      title: `질문 ${a.questionId}`,
      description: null,
      required: false,
      options: [],
      rows: [],
      validation: null,
      order: i,
    })),
    logic: [],
    editableUntil: null,
    canEdit: false,
    contentMissing: true,
  };
}

/**
 * 서버에는 "내 응답"과 "폼 내용"이 따로 있어서 둘을 합쳐 화면용 모양으로 만든다.
 * 서버가 응답자에게 알려 주지 않는 것: 수정 허용 여부·수정 기한(allowEdit, editUntil), 신청 폼 접수 번호.
 * 그래서 마감 전이면 수정할 수 있다고 보고, 막혀 있으면 수정 요청이 서버 오류 메시지로 거절된다.
 */
export function useMySubmission(formId: number, enabled = true) {
  return useQuery({
    queryKey: ["my-submission", formId],
    queryFn: async (): Promise<MySubmission> => {
      const [mine, resultsPublic] = await Promise.all([
        api<RawMine>(`/forms/${formId}/responses/me`),
        api<unknown>(`/forms/${formId}/results/public`).then(
          () => true,
          () => false,
        ),
      ]);
      const content = await loadContent(formId, mine);
      return {
        formId,
        ...content,
        version: mine.version,
        submittedAt: mine.submittedAt,
        resultsPublic,
        answers: Object.fromEntries(mine.answers.map((x) => [x.questionId, content.contentMissing ? plain(x.value) : x.value])),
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
