"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiRaw } from "./api";
import type { FormStatus } from "./form-status";
import type { FormTemplate } from "./form-templates";

export type FormRole = "OWNER" | "EDITOR" | "RESULT_MANAGER" | "VIEWER";

export const FORM_ROLE_LABEL: Record<FormRole, string> = {
  OWNER: "내가 만든 폼",
  EDITOR: "편집자",
  RESULT_MANAGER: "결과 관리자",
  VIEWER: "조회자",
};

/** GET /forms 항목 */
export type FormSummary = {
  id: number;
  title: string;
  status: FormStatus;
  role: FormRole;
  responseCount: number;
  /** 아래 네 가지는 서버가 아직 안 줄 수 있다. 없으면 카드에서 그 줄을 뺀다 */
  /** 응답 대상 인원 (진행 바와 "응답 N / M명") */
  targetCount?: number | null;
  /** 응답 대상 이름. 예: "전교생", "2학년", "1, 2학년" */
  audienceLabel?: string | null;
  /** 폼을 만든 사람. 내가 만든 폼이 아닐 때 "조회자 · 박서연 소유"로 보인다 */
  owner?: { name: string } | null;
  /** 지금 DM을 보낼 수 있는 미제출자 수 ("곧 마감되는 폼"의 알림 보내기 버튼) */
  sendableCount?: number | null;
  openAt: string | null;
  closeAt: string | null;
  updatedAt: string;
};

export type PageMeta = { page: number; size: number; totalCount: number };

export type FormsScope = "owned" | "shared" | "all";

export function useForms(scope: FormsScope, keyword?: string) {
  return useQuery({
    queryKey: ["forms", scope, keyword ?? ""],
    queryFn: async () => {
      const { data, meta } = await apiRaw<FormSummary[], PageMeta>("/forms", {
        query: { scope, keyword: keyword || undefined, size: 100 },
      });
      return { items: data, meta };
    },
  });
}

export function useCreateForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { title: string; description?: string }) =>
      api<{ id: number; title: string; status: FormStatus; revision: number }>(
        "/forms",
        { method: "POST", body },
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["forms"] }),
  });
}

export function useDeleteForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formId: number) => api<void>(`/forms/${formId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["forms"] }),
  });
}

/**
 * 템플릿으로 폼을 만든다. 서버에 템플릿 API가 없어서 폼 → 섹션 → 질문 순서로 채운다.
 * 도중에 실패하면 만들다 만 폼이 목록에 남는다(그래서 onSettled에서 목록을 다시 받는다).
 */
export function useCreateFromTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (template: FormTemplate) => {
      const form = await api<{ id: number }>("/forms", { method: "POST", body: { title: template.title } });
      const section = await api<{ id: number }>(`/forms/${form.id}/sections`, {
        method: "POST",
        body: { title: template.sectionTitle, order: 1 },
      });
      for (const [i, q] of template.questions.entries()) {
        await api(`/forms/${form.id}/questions`, {
          method: "POST",
          body: {
            sectionId: section.id,
            order: i + 1,
            type: q.type,
            title: q.title,
            required: q.required ?? false,
            ...(q.options && { options: q.options.map((label) => ({ label })) }),
            ...(q.validation && { validation: q.validation }),
          },
        });
      }
      return form;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["forms"] }),
  });
}
