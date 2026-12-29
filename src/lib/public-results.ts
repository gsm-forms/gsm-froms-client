import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { toQuestionSummary, type RawStatistics } from "./results";

/**
 * 응답자에게 보여 주는 공개 결과 (피그마 R20, R21).
 *   GET /forms/:id/results/public → { title, totalResponses, questions[] } (통계 API와 같은 모양)
 *     공개 전이거나 볼 수 없으면 403 RESULT_NOT_PUBLIC. 공개 시각은 서버가 알려 주지 않는다.
 *   GET /forms/:id/responses/me   → 내가 고른 보기를 표시하는 데 쓴다 (실패하면 표시만 빠진다)
 * 퍼센트는 프론트가 계산한다. 5명 미만 응답은 서버가 숨기고(hidden), 글 질문은 TEXT로 숨긴다.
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

type RawPublic = RawStatistics & { title: string };
type MyAnswers = { answers: { questionId: number; value: unknown }[] };

const TEXT_TYPES = new Set(["SHORT_TEXT", "LONG_TEXT"]);

const picked = (value: unknown): Set<string> => new Set((Array.isArray(value) ? value : [value]).map(String));

export function usePublicResults(formId: number) {
  return useQuery({
    queryKey: ["public-results", formId],
    queryFn: async (): Promise<PublicResults> => {
      const [raw, mine] = await Promise.all([
        api<RawPublic>(`/forms/${formId}/results/public`),
        api<MyAnswers>(`/forms/${formId}/responses/me`).catch(() => null),
      ]);
      const mineBy = new Map((mine?.answers ?? []).map((a) => [a.questionId, picked(a.value)]));
      return {
        formId,
        title: raw.title,
        closeAt: null,
        responseCount: raw.totalResponses,
        questions: raw.questions.map((q) => {
          const s = toQuestionSummary(q);
          const base = { id: q.questionId, title: q.title, answerCount: s.answered };
          if (TEXT_TYPES.has(q.type)) return { ...base, hidden: "TEXT" as const };
          if (s.hidden) return { ...base, hidden: "TOO_FEW" as const };
          const mineSet = mineBy.get(q.questionId);
          return {
            ...base,
            ...(s.average !== undefined && { average: s.average }),
            ...(s.choices && {
              bars: s.choices.map((c) => ({
                label: c.label,
                percent: s.answered > 0 ? ((c.count ?? 0) / s.answered) * 100 : 0,
                mine: mineSet?.has(c.id) ?? false,
              })),
            }),
          };
        }),
      };
    },
    retry: false,
  });
}
