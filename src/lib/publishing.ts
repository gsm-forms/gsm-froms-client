"use client";

import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "./api";
import type { Audience } from "./form-types";

export type AudiencePreview = {
  before: number;
  after: number;
  added: number;
  removed: number;
  alreadySubmittedRemoved: number;
};

/** 미리보기 쿼리: grades=1,2 / classes=1-2,2-3 */
function audienceQuery(a: Audience): Record<string, string> {
  if (a.type === "GRADE") return { type: "GRADE", grades: a.grades.join(",") };
  if (a.type === "CLASS") {
    return { type: "CLASS", classes: a.classes.map((c) => `${c.grade}-${c.classNum}`).join(",") };
  }
  if (a.type === "CUSTOM") return { type: "CUSTOM", studentIds: a.studentIds.join(",") };
  return { type: "ALL" };
}

export const isAudienceComplete = (a: Audience) =>
  a.type === "ALL" ||
  (a.type === "GRADE" && a.grades.length > 0) ||
  (a.type === "CLASS" && a.classes.length > 0) ||
  (a.type === "CUSTOM" && a.studentIds.length > 0 && a.studentIds.length <= 1000);

/** GET /forms/:id/audience. CUSTOM이면 지정 학생의 이름·학번도 온다 */
type SavedAudienceResponse = {
  type: Audience["type"];
  grades: number[] | null;
  classes: { grade: number; classNum: number }[] | null;
  studentIds: number[];
  students?: Student[];
};

export type SavedAudience = { audience: Audience; students: Student[] };

export const savedAudienceKey = (formId: number) => ["audience", formId] as const;

/** 서버에 저장된 응답 대상. 한 번도 저장하지 않았으면 전교생으로 온다 */
export function useSavedAudience(formId: number, enabled: boolean) {
  return useQuery({
    queryKey: savedAudienceKey(formId),
    queryFn: async (): Promise<SavedAudience> => {
      const res = await api<SavedAudienceResponse>(`/forms/${formId}/audience`);
      const audience: Audience =
        res.type === "GRADE"
          ? { type: "GRADE", grades: res.grades ?? [] }
          : res.type === "CLASS"
            ? { type: "CLASS", classes: res.classes ?? [] }
            : res.type === "CUSTOM"
              ? { type: "CUSTOM", studentIds: res.studentIds }
              : { type: "ALL" };
      return { audience, students: res.students ?? [] };
    },
    enabled,
    retry: false,
  });
}

/** 저장하기 전에 한 번만 물어볼 때 쓴다 */
export const fetchAudiencePreview = (formId: number, audience: Audience) =>
  api<AudiencePreview>(`/forms/${formId}/audience/preview`, { query: audienceQuery(audience) });

/** 응답 대상을 바꾸면 몇 명이 대상이 되는지 */
export function useAudiencePreview(formId: number, audience: Audience) {
  return useQuery({
    queryKey: ["audience-preview", formId, audienceQuery(audience)],
    queryFn: () =>
      api<AudiencePreview>(`/forms/${formId}/audience/preview`, { query: audienceQuery(audience) }),
    enabled: isAudienceComplete(audience),
    retry: false,
    staleTime: 60_000,
  });
}

/** 공유 링크와 QR. 게시(예약 포함) 중인 폼에서만 있다 */
export function useShare(formId: number, enabled: boolean) {
  return useQuery({
    queryKey: ["share", formId],
    queryFn: () => api<{ url: string; qrCodeUrl: string }>(`/forms/${formId}/share`),
    enabled,
    retry: false,
  });
}

export const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : "불러오지 못했어요");

/** GET /students: 이름·학번으로 재학생을 찾는다 (학생 계정만 쓸 수 있다) */
export type Student = { id: number; name: string; studentNumber: number };

export function useStudentSearch(keyword: string) {
  return useQuery({
    queryKey: ["students", keyword],
    queryFn: () => api<Student[]>("/students", { query: { keyword, size: 20 } }),
    enabled: keyword.length > 0,
    retry: false,
    staleTime: 60_000,
  });
}

/** GET /forms/:id/versions 항목 */
export type VersionSummary = {
  version: number;
  publishedAt: string;
  publishedBy: { id: number; name: string | null } | null;
  responseCount: number;
};

/** GET /forms/:id/versions/:v — 게시한 시점의 폼 내용 */
export type VersionContent = {
  version: number;
  publishedAt: string;
  title: string;
  description: string | null;
  sections: import("./form-types").Section[];
  questions: import("./form-types").Question[];
  logic: import("./form-types").LogicRule[];
};

export const useVersions = (formId: number, enabled: boolean) =>
  useQuery({
    queryKey: ["versions", formId],
    queryFn: () => api<VersionSummary[]>(`/forms/${formId}/versions`),
    enabled,
    retry: false,
  });

export const useVersion = (formId: number, version: number | null) =>
  useQuery({
    queryKey: ["version", formId, version],
    queryFn: () => api<VersionContent>(`/forms/${formId}/versions/${version}`),
    enabled: version !== null,
    retry: false,
    staleTime: Infinity, // 한 번 발행한 버전은 바뀌지 않는다
  });
