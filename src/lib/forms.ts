"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiRaw } from "./api";
import type { FormStatus } from "./form-status";

export type FormRole = "OWNER" | "EDITOR" | "RESULT_MANAGER" | "VIEWER";

export const FORM_ROLE_LABEL: Record<FormRole, string> = {
  OWNER: "내가 만든 폼",
  EDITOR: "편집자",
  RESULT_MANAGER: "결과 관리자",
  VIEWER: "보기 전용",
};

/** GET /forms 항목 */
export type FormSummary = {
  id: number;
  title: string;
  status: FormStatus;
  role: FormRole;
  responseCount: number;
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
