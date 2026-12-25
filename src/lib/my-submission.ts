import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AnswerValue } from "./answers";
import { api } from "./api";
import type { LogicRule, Question, Section } from "./form-types";
import type { RespondForm } from "./respond";

/**
 * 내 제출 보기·수정·취소 (피그마 R6, O3).
 * 서버 API:
 *   GET    /forms/:id/responses/me → { responseId, receipt, version, answers, submittedAt, updatedAt, history, allowEdit, editUntil, title, sections, questions, logic } (제출한 적 없으면 404)
 *   PUT    /forms/:id/responses/me   body { answers: [{ questionId, value }] }
 *   DELETE /forms/:id/responses/me → 204 (신청 폼은 취소: 기록은 남고 status가 CANCELLED가 되며, 마감 전에는 POST /forms/:id/responses로 다시 신청할 수 있다)
 */
export type MySubmission = {
  formId: number;
  title: string;
  /** 신청 폼이면 접수/취소 상태가 붙는다. 서버가 안 주면 설문 */
  kind?: "SURVEY" | "APPLICATION";
  /** 접수 번호(12자리 코드). 옛 서버는 주지 않는다 */
  receipt?: string;
  status?: "SUBMITTED" | "CANCELLED";
  cancelledAt?: string | null;
  version: number;
  submittedAt: string;
  /** 수정할 수 있는 마지막 시각. 수정할 수 없거나 기한이 없으면 null */
  editableUntil: string | null;
  canEdit: boolean;
  /** 취소는 수정을 막은 폼에서도 마감 전까지 할 수 있다 */
  canCancel: boolean;
  /** 만든 사람이 수정을 막은 폼 */
  editLocked: boolean;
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
  /** 아래는 옛 서버에는 없다 */
  receipt?: string;
  allowEdit?: boolean;
  editUntil?: string | null;
  title?: string;
  sections?: Section[];
  questions?: Question[];
  logic?: LogicRule[];
};

type Content = Pick<MySubmission, "title" | "sections" | "questions" | "logic" | "contentMissing">;

/** 값을 글로 바꾼다. 질문 내용을 모를 때 답을 그대로 보여 주려고 쓴다 */
const plain = (v: AnswerValue): string =>
  Array.isArray(v) ? v.join(", ") : typeof v === "object" && v !== null ? Object.entries(v).map(([k, x]) => `${k}: ${x}`).join(", ") : String(v);

/**
 * 질문 내용을 가져온다. 서버는 답한 버전의 질문을 내 응답과 함께 준다.
 * 함께 주지 않는 옛 서버면 응답 화면, 게시 버전 순서로 읽고, 둘 다 안 되면 질문 번호로 답만 보여 준다.
 */
async function loadContent(formId: number, mine: RawMine, form: RespondForm | null): Promise<Content> {
  if (mine.sections && mine.questions && mine.logic) {
    return { title: mine.title ?? form?.title ?? "내 제출", sections: mine.sections, questions: mine.questions, logic: mine.logic };
  }
  if (form) return { title: form.title, sections: form.sections, questions: form.questions, logic: form.logic };
  try {
    const v = await api<{ title: string; sections: Section[]; questions: Question[]; logic: LogicRule[] }>(`/forms/${formId}/versions/${mine.version}`);
    return { title: v.title, sections: v.sections, questions: v.questions, logic: v.logic };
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
    contentMissing: true,
  };
}

/** 고치거나 취소할 수 있는지. 응답 화면이 열려 있어야 하고(마감·일시정지면 안 열린다), 수정은 폼 설정도 따른다 */
function permissions(mine: RawMine, form: RespondForm | null) {
  const now = Date.now();
  const open = !!form && (!form.closeAt || new Date(form.closeAt).getTime() > now);
  const allowEdit = mine.allowEdit ?? true;
  const canEdit = open && allowEdit && (!mine.editUntil || new Date(mine.editUntil).getTime() > now);
  const deadlines = [form?.closeAt, mine.editUntil].filter((d): d is string => !!d).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  return { canEdit, canCancel: open, editLocked: !allowEdit, editableUntil: canEdit ? (deadlines[0] ?? null) : null };
}

export function useMySubmission(formId: number, enabled = true) {
  return useQuery({
    queryKey: ["my-submission", formId],
    queryFn: async (): Promise<MySubmission> => {
      const [mine, form, resultsPublic] = await Promise.all([
        api<RawMine>(`/forms/${formId}/responses/me`),
        api<RespondForm>(`/forms/${formId}/respond`).catch(() => null),
        api<unknown>(`/forms/${formId}/results/public`).then(
          () => true,
          () => false,
        ),
      ]);
      const content = await loadContent(formId, mine, form);
      return {
        formId,
        ...content,
        ...permissions(mine, form),
        receipt: mine.receipt,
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
