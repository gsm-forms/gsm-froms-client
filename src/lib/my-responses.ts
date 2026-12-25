import { useQuery } from "@tanstack/react-query";
import { apiRaw } from "./api";
import type { FormStatus } from "./form-status";
import type { PageMeta } from "./forms";

/**
 * 내가 응답한 폼 목록 (홈 "참여한 폼", 피그마 H4).
 *   GET /responses/me?page&size → { responseId, formId, formTitle, submittedAt, status }[] (최근 제출순)
 * status는 폼의 현재 상태다. 만든 사람, 마감 시각, 수정 가능 여부는 서버가 주지 않는다.
 */
export type MyResponse = {
  responseId: string;
  formId: number;
  formTitle: string;
  submittedAt: string;
  status: FormStatus;
};

export const useMyResponses = (enabled: boolean) =>
  useQuery({
    queryKey: ["my-responses"],
    queryFn: async () => (await apiRaw<MyResponse[], PageMeta>("/responses/me", { query: { size: 100 } })).data,
    enabled,
    retry: false,
  });
