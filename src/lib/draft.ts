import type { Answers } from "./answers";

/**
 * 응답 임시 저장 (피그마 R22 "작성하던 답변이 있어요", O4).
 * 서버의 임시 저장 API는 쓰지 않고 이 브라우저의 localStorage에만 둔다(#117). 제출하면 지운다.
 * 키에 학번을 넣어 같은 컴퓨터를 같이 쓰는 다른 학생의 답변이 보이지 않게 한다.
 */
export type Draft = { answers: Answers; savedAt: string; uploadedAt?: Record<string, string> };

// 서버는 올리고 하루 넘게 제출하지 않은 파일을 지운다
const KEEP_FILE_MS = 24 * 60 * 60 * 1000;

export const draftKey = (formId: number, studentNumber: number) => `gsm-forms:draft:${formId}:${studentNumber}`;

function read(key: string): Draft | null {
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

const fileIds = (answers: Answers, questionId: number) => {
  const value = answers[questionId];
  return Array.isArray(value) ? value : [];
};

/** 파일을 올린 시각. 따로 적어 두기 전에 저장한 초안은 저장 시각으로 본다 */
const uploadTime = (draft: Draft, id: string) => draft.uploadedAt?.[id] ?? draft.savedAt;

/** 저장된 답을 읽는다. 서버에서 지워졌을 파일은 빼고, 그런 질문의 id를 expired에 담는다 */
export function loadDraft(key: string, fileQuestionIds: number[]): (Draft & { expired: number[] }) | null {
  const draft = read(key);
  if (!draft) return null;
  const answers = { ...draft.answers };
  const expired: number[] = [];
  for (const questionId of fileQuestionIds) {
    const ids = fileIds(answers, questionId);
    const alive = ids.filter((id) => Date.now() - Date.parse(uploadTime(draft, id)) < KEEP_FILE_MS);
    if (alive.length === ids.length) continue;
    expired.push(questionId);
    if (alive.length) answers[questionId] = alive;
    else delete answers[questionId];
  }
  return { ...draft, answers, expired };
}

export function saveDraft(key: string, answers: Answers, fileQuestionIds: number[]) {
  try {
    const hasAny = Object.values(answers).some((v) => v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0));
    if (!hasAny) {
      window.localStorage.removeItem(key);
      return;
    }
    const savedAt = new Date().toISOString();
    const previous = read(key);
    const known = new Set(previous ? fileQuestionIds.flatMap((q) => fileIds(previous.answers, q)) : []);
    // 처음 보는 파일은 방금 올린 것이다
    const uploadedAt = Object.fromEntries(
      fileQuestionIds.flatMap((q) => fileIds(answers, q)).map((id) => [id, previous && known.has(id) ? uploadTime(previous, id) : savedAt]),
    );
    window.localStorage.setItem(key, JSON.stringify({ answers, savedAt, uploadedAt } satisfies Draft));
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
