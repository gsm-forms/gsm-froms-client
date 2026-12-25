import { useMutation } from "@tanstack/react-query";
import { api } from "./api";

/**
 * 폼 신고 (피그마 O18, R22).
 * POST /forms/:id/reports { reason, detail? }. reason은 IMPERSONATION | ABUSE | PRIVACY | OTHER, detail은 최대 2000자.
 * 누가 신고했는지는 만든 사람에게 알리지 않는다.
 */
export const REPORT_REASONS = [
  { value: "IMPERSONATION", label: "학교나 다른 사람을 사칭해요" },
  { value: "PRIVACY", label: "필요 이상의 개인정보를 물어요" },
  { value: "ABUSE", label: "부적절하거나 불쾌한 내용이 있어요" },
  { value: "OTHER", label: "기타" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export function useReportForm(formId: number) {
  return useMutation({
    mutationFn: (body: { reason: ReportReason; detail?: string }) => api<void>(`/forms/${formId}/reports`, { method: "POST", body }),
  });
}
