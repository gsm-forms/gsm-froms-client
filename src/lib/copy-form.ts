import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { FormDetail } from "./form-types";

/**
 * 폼 복제와 템플릿 저장 (피그마 E8, O15).
 * - 복제: 서버에 복제 API가 없어서 원본을 읽어 새 폼 → 섹션 → 질문 순서로 다시 만든다. 분기 규칙과 설정은 옮기지 않는다.
 *   도중에 실패하면 만들다 만 폼이 남는다(그래서 onSettled에서 목록을 다시 받는다).
 * - 템플릿 저장: 서버에 아직 없는 API다. POST /templates { formId, name } 을 가정하고 호출하며,
 *   서버에 경로가 없으면 오류가 그대로 토스트로 보인다.
 */
export function useDuplicateForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (formId: number) => {
      const src = await api<FormDetail>(`/forms/${formId}`);
      const copy = await api<{ id: number }>("/forms", {
        method: "POST",
        body: { title: `${src.title} 사본`, ...(src.description && { description: src.description }) },
      });
      const sectionIds = new Map<number, number>();
      for (const s of [...src.sections].sort((a, b) => a.order - b.order)) {
        const made = await api<{ id: number }>(`/forms/${copy.id}/sections`, {
          method: "POST",
          body: { title: s.title, order: s.order, ...(s.description && { description: s.description }) },
        });
        sectionIds.set(s.id, made.id);
      }
      for (const q of [...src.questions].sort((a, b) => a.order - b.order)) {
        const sectionId = sectionIds.get(q.sectionId);
        if (!sectionId) continue;
        await api(`/forms/${copy.id}/questions`, {
          method: "POST",
          body: {
            sectionId,
            order: q.order,
            type: q.type,
            title: q.title,
            required: q.required,
            ...(q.description && { description: q.description }),
            ...(q.options.length > 0 && { options: q.options.map((o) => ({ label: o.label })) }),
            ...(q.rows.length > 0 && { rows: q.rows.map((r) => ({ label: r.label })) }),
            ...(q.validation && { validation: q.validation }),
          },
        });
      }
      return copy;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["forms"] }),
  });
}

export function useSaveTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ formId, name }: { formId: number; name: string }) =>
      api<{ id: number }>("/templates", { method: "POST", body: { formId, name } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["templates"] }),
  });
}

/** 내 템플릿 한 개 (서버에 아직 없는 API: GET /templates 를 가정한다) */
export type MyTemplate = { id: number; name: string; questionCount: number; savedAt: string };

/** GET /templates. 서버에 경로가 없으면 오류가 나므로 화면에서는 목록이 없는 것으로 보고 숨긴다 */
export function useMyTemplates(enabled: boolean) {
  return useQuery({
    queryKey: ["templates"],
    queryFn: () => api<MyTemplate[]>("/templates"),
    enabled,
    retry: false,
  });
}

/** 내 템플릿으로 새 폼 만들기 (서버에 아직 없는 API: POST /templates/:id/forms → { id } 를 가정한다) */
export function useCreateFromMyTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (templateId: number) => api<{ id: number }>(`/templates/${templateId}/forms`, { method: "POST" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["forms"] }),
  });
}
