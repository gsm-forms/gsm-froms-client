import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

/**
 * 공동작업자 초대·권한 회수 (피그마 S1 "GSM/Collaborator invite").
 * 서버 API:
 *   GET    /forms/:id/collaborators        → { id, studentId, name, role, status }[]
 *   POST   /forms/:id/collaborators        body { studentId, role } → { id, status: "PENDING" }
 *   DELETE /forms/:id/collaborators/:id    → 204
 *   GET    /students?keyword=이름 또는 학번 → Student[] (학생 계정만)
 */
export type CollaboratorRole = "EDITOR" | "RESULT_MANAGER" | "VIEWER";

export const COLLABORATOR_ROLE_LABEL: Record<CollaboratorRole, string> = {
  EDITOR: "편집자",
  RESULT_MANAGER: "결과 관리자",
  VIEWER: "조회자",
};

export type Collaborator = {
  id: number;
  studentId: number;
  name: string;
  role: CollaboratorRole;
  /** 초대받은 학생이 수락했는지 */
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "REVOKED";
};

export type Student = { id: number; name: string; studentNumber: number };

export function useCollaborators(formId: number) {
  return useQuery({
    queryKey: ["collaborators", formId],
    queryFn: () => api<Collaborator[]>(`/forms/${formId}/collaborators`),
  });
}

export function useInvite(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { studentId: number; role: CollaboratorRole }) =>
      api<{ id: number; status: string }>(`/forms/${formId}/collaborators`, { method: "POST", body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["collaborators", formId] }),
  });
}

export function useRevoke(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/forms/${formId}/collaborators/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["collaborators", formId] }),
  });
}

export function useStudentSearch(q: string) {
  const keyword = q.trim();
  return useQuery({
    queryKey: ["student-search", keyword],
    queryFn: () => api<Student[]>("/students", { query: { keyword, size: 10 } }),
    enabled: keyword.length >= 1,
    staleTime: 30_000,
  });
}
