import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiRaw } from "./api";
import type { PageMeta } from "./forms";

/**
 * 신청 검토 (피그마 V7 신청 명단 + 승인·반려). 서버 API, 소유자와 결과 관리자만:
 *   GET  /forms/:id/applications?status&page&size → { responseId, respondent?: { name, studentNumber }, status, submittedAt }[]
 *        익명 폼은 respondent가 없다. 취소한 신청(CANCELED)도 같이 온다. 오래된 신청부터 준다.
 *   POST /forms/:id/applications/:responseId/review { decision: "APPROVE" | "REJECT", reason? } → { status }
 *        반려는 reason이 필수(400 REASON_REQUIRED). 반려한 신청을 다시 승인할 때 정원이 차 있으면 거절된다.
 */
export const APPLICATION_STATUSES = ["PENDING_REVIEW", "APPROVED", "REJECTED", "WAITLISTED", "CANCELED"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  PENDING_REVIEW: "검토 대기",
  APPROVED: "승인됨",
  REJECTED: "반려됨",
  WAITLISTED: "대기 중",
  CANCELED: "취소됨",
};

export type Application = {
  responseId: string;
  respondent?: { name: string | null; studentNumber: number | null } | null;
  status: ApplicationStatus;
  submittedAt: string;
};

export const useApplications = (formId: number, page: number, size: number, status?: ApplicationStatus) =>
  useQuery({
    queryKey: ["applications", formId, page, size, status ?? "ALL"],
    queryFn: async () => {
      const { data, meta } = await apiRaw<Application[], PageMeta>(`/forms/${formId}/applications`, {
        query: { page, size, status },
      });
      return { items: data, meta: meta ?? { page, size, totalCount: data.length } };
    },
    retry: false,
    placeholderData: (prev) => prev,
  });

/** 검토 대기 수 (탭 옆 숫자) */
export const usePendingCount = (formId: number) =>
  useQuery({
    queryKey: ["applications", formId, "pending-count"],
    queryFn: async () => {
      const { meta } = await apiRaw<Application[], PageMeta>(`/forms/${formId}/applications`, {
        query: { status: "PENDING_REVIEW", size: 1 },
      });
      return meta?.totalCount ?? 0;
    },
    retry: false,
  });

export function useReview(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ responseId, decision, reason }: { responseId: string; decision: "APPROVE" | "REJECT"; reason?: string }) =>
      api<{ status: ApplicationStatus }>(`/forms/${formId}/applications/${responseId}/review`, {
        method: "POST",
        body: { decision, ...(reason && { reason }) },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["applications", formId] }),
  });
}
