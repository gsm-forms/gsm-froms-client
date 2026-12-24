import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

/**
 * 응답자에게 보여 주는 공개 결과 (피그마 R20, R21).
 * 서버에 아직 없는 API를 가정한다: GET /forms/:id/results/public
 *   성공 → PublicResults. 아직 공개 전이면 423, body의 error.details.publicAt에 공개 시각.
 *   선택형은 보기마다 비율(percent, 0~100)과 내가 고른 보기(mine), 5명 미만 응답이면 hidden "TOO_FEW",
 *   글 질문은 hidden "TEXT"로 내려 준다.
 */
export type PublicBar = { label: string; percent: number; mine: boolean };

export type PublicQuestion = {
  id: number;
  title: string;
  answerCount: number;
  average?: number;
  bars?: PublicBar[];
  hidden?: "TOO_FEW" | "TEXT";
};

export type PublicResults = {
  formId: number;
  title: string;
  closeAt: string | null;
  responseCount: number;
  questions: PublicQuestion[];
};

export function usePublicResults(formId: number) {
  return useQuery({
    queryKey: ["public-results", formId],
    queryFn: () => api<PublicResults>(`/forms/${formId}/results/public`),
    retry: false,
  });
}
