import type { Answers } from "./answers";

/**
 * 응답 임시 저장 (피그마 R22 "작성하던 답변이 있어요", O4).
 * 서버에 임시 저장 API가 없어서 이 브라우저의 localStorage에만 둔다. 제출하면 지운다.
 * 키에 학번을 넣어 같은 컴퓨터를 같이 쓰는 다른 학생의 답변이 보이지 않게 한다.
 */
export type Draft = { answers: Answers; savedAt: string };

export const draftKey = (formId: number, studentNumber: number) => `gsm-forms:draft:${formId}:${studentNumber}`;

export function loadDraft(key: string): Draft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const draft = JSON.parse(raw) as Draft;
    return draft && typeof draft === "object" && draft.answers && draft.savedAt ? draft : null;
  } catch {
    return null;
  }
}

export function saveDraft(key: string, answers: Answers) {
  try {
    const hasAny = Object.values(answers).some((v) => v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0));
    if (!hasAny) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify({ answers, savedAt: new Date().toISOString() } satisfies Draft));
  } catch {
    // 저장 공간이 없거나 막혀 있으면 임시 저장만 건너뛴다
  }
}

export function clearDraft(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // 위와 같다
  }
}
