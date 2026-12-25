import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

/**
 * 폼 복제와 템플릿 (피그마 E8, O15). 모두 서버 API를 쓴다.
 *   POST /forms/:id/duplicate           → { id } 복제 (분기·설정까지 서버가 옮긴다)
 *   POST /forms/:id/template {name}     → { templateId } 내 템플릿으로 저장
 *   GET  /templates                     → { id, name, createdAt }[]
 *   POST /templates/:id/forms {title}   → { id } 템플릿으로 새 폼
 */
export function useDuplicateForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formId: number) => api<{ id: number }>(`/forms/${formId}/duplicate`, { method: "POST" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["forms"] }),
  });
}

export function useSaveTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ formId, name }: { formId: number; name: string }) =>
      api<{ templateId: number }>(`/forms/${formId}/template`, { method: "POST", body: { name } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["templates"] }),
  });
}

/** 내 템플릿 한 개 */
export type MyTemplate = { id: number; name: string; createdAt: string };

/** GET /templates. 오류가 나면 화면에서는 목록이 없는 것으로 보고 숨긴다 */
export function useMyTemplates(enabled: boolean) {
  return useQuery({
    queryKey: ["templates"],
    queryFn: () => api<MyTemplate[]>("/templates"),
    enabled,
    retry: false,
  });
}

/** 내 템플릿으로 새 폼 만들기. 제목은 템플릿 이름으로 시작한다 */
export function useCreateFromMyTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) => api<{ id: number }>(`/templates/${id}/forms`, { method: "POST", body: { title: name } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["forms"] }),
  });
}
