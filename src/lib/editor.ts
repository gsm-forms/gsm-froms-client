"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import { ApiError, apiRaw } from "./api";
import {
  isEditableStatus,
  type Audience,
  type ChoiceInput,
  type FormSettings,
  type LogicRule,
  type FormDetail,
  type Question,
  type QuestionType,
  type Section,
} from "./form-types";

export type StatusAction = "PUBLISH" | "SCHEDULE" | "PAUSE" | "RESUME" | "CLOSE" | "ARCHIVE";

type Loaded = { form: FormDetail; etag: string | null };

type QuestionPatch = Partial<{
  type: QuestionType;
  title: string;
  description: string | null;
  required: boolean;
  options: ChoiceInput[];
  rows: ChoiceInput[];
  validation: Record<string, unknown> | null;
  /** 서버에 아직 없는 필드로 가정한다 (선택지 순서 섞기, 피그마 E4) */
  shuffleOptions: boolean;
}>;

/** 새 항목의 순서 값: 지운 항목 때문에 빈칸이 있어도 겹치지 않게 마지막 값 + 1 */
const nextOrder = (items: { order: number }[]) => items.reduce((max, i) => Math.max(max, i.order + 1), 0);

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

/**
 * 폼 편집 상태와 저장 동작.
 * 서버는 If-Match(ETag)가 최신일 때만 고치고 매번 새 ETag를 주므로,
 * 모든 쓰기를 한 줄(큐)로 세워 직전 응답의 ETag를 다음 요청에 쓴다.
 */
/** changes: [필드 이름, 보여 줄 이름, 내 값] */
export type Conflict = { changes: [string, string, string][]; path: string; retry: () => void };

const FIELD_LABEL: Record<string, string> = { title: "제목", description: "설명", required: "필수 여부", anonymity: "익명 수준", visibility: "공개 범위", resultVisibility: "결과 공개", closeAt: "마감 시각", openAt: "시작 시각" };

const VALUE_LABEL: Record<string, string> = { NAMED: "실명", CREATOR_ANONYMOUS: "제작자 익명", UNLINKED: "비연결 익명", PRIVATE: "제작자만", AFTER_CLOSE: "마감 후 공개", PUBLIC: "바로 공개", LINK: "링크로만", LISTED: "목록에 표시" };

/** 화면에 보여 줄 값 */
export function displayValue(v: unknown): string {
  return v === null || v === undefined || v === "" ? "(비어 있음)" : typeof v === "boolean" ? (v ? "켬" : "끔") : (VALUE_LABEL[String(v)] ?? String(v));
}

/** 충돌로 못 보낸 요청 본문에서 사람이 읽을 수 있는 값만 뽑는다 */
export function summarize(body: unknown): [string, string, string][] {
  if (!body || typeof body !== "object" || Array.isArray(body)) return [];
  return Object.entries(body as Record<string, unknown>)
    .filter(([, v]) => v === null || ["string", "number", "boolean"].includes(typeof v))
    .map(([k, v]) => [k, FIELD_LABEL[k] ?? k, displayValue(v)]);
}

export const formQueryKey = (formId: number) => ["form", formId] as const;

export async function fetchForm(formId: number): Promise<Loaded> {
  const { data, headers } = await apiRaw<FormDetail>(`/forms/${formId}`);
  return { form: data, etag: headers.get("ETag") };
}

export function useFormEditor(formId: number) {
  const queryClient = useQueryClient();
  const key = formQueryKey(formId);

  const query = useQuery({
    queryKey: key,
    queryFn: () => fetchForm(formId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [pending, setPending] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const retryRef = useRef<((m: "POST" | "PATCH" | "PUT" | "DELETE", p: string, b: unknown, a?: unknown) => unknown) | null>(null);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  // 실행 취소/다시 실행 (피그마 E1). 제목·설명·질문 고치기만 담는다. 지우기는 토스트의 "되돌리기"가 맡는다
  type Step = { undo: () => Promise<unknown>; redo: () => Promise<unknown> };
  const undoStack = useRef<Step[]>([]);
  const redoStack = useRef<Step[]>([]);
  const [historySize, setHistorySize] = useState({ undo: 0, redo: 0 });
  const bumpHistory = () => setHistorySize({ undo: undoStack.current.length, redo: redoStack.current.length });
  const record = (step: Step) => {
    undoStack.current.push(step);
    if (undoStack.current.length > 50) undoStack.current.shift();
    redoStack.current = [];
    bumpHistory();
  };

  const refetch = useCallback(
    () => queryClient.refetchQueries({ queryKey: key }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queryClient, formId],
  );

  /** 쓰기 요청 하나를 큐에 넣는다. apply가 없으면 끝나고 폼을 다시 받아 온다 */
  const mutate = useCallback(
    <T>(
      method: "POST" | "PATCH" | "PUT" | "DELETE",
      path: string,
      body: unknown,
      apply?: (data: T, form: FormDetail) => FormDetail,
    ): Promise<T | undefined> => {
      setPending((n) => n + 1);
      setError(null);
      setConflict(null);
      const job = async () => {
        const current = queryClient.getQueryData<Loaded>(key);
        try {
          const res = await apiRaw<T>(path, {
            method,
            body,
            ifMatch: current?.etag ?? undefined,
          });
          const etag = res.headers.get("ETag") ?? current?.etag ?? null;
          if (apply) {
            queryClient.setQueryData<Loaded>(key, (old) =>
              old ? { form: apply(res.data, old.form), etag } : old,
            );
          } else {
            await refetch();
          }
          return res.data;
        } catch (e) {
          // 같은 409라도 정지·게시 후 수정 불가 같은 다른 이유가 있어서, 리비전이 어긋난 경우만 충돌로 본다
          const conflict = e instanceof ApiError && (e.status === 412 || (e.status === 409 && e.code === "REVISION_CONFLICT"));
          if (conflict) setConflict({ changes: summarize(body), path, retry: () => void retryRef.current?.(method, path, body, apply) });
          const message = conflict
            ? "다른 곳에서 폼이 바뀌어서 최신 내용으로 다시 불러왔어요"
            : e instanceof ApiError
              ? e.message
              : "저장하지 못했어요";
          setError(message);
          // 자동 저장이 연달아 실패해도 알림이 쌓이지 않게 같은 id로 갱신한다
          toast(message, { id: "editor-error" });
          await refetch().catch(() => undefined);
          return undefined;
        } finally {
          setPending((n) => n - 1);
        }
      };
      const run = queue.current.then(job);
      queue.current = run.catch(() => undefined);
      return run;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queryClient, formId, refetch],
  );

  useEffect(() => {
    retryRef.current = mutate as never;
  }, [mutate]);

  const form = query.data?.form;
  const editable = !!form && isEditableStatus(form.status) && (form.role === "OWNER" || form.role === "EDITOR");

  const sections = form ? [...form.sections].sort(byOrder) : [];
  const questionsOf = (sectionId: number) =>
    form ? form.questions.filter((q) => q.sectionId === sectionId).sort(byOrder) : [];

  /** 순서 변경 요청 본문. 서버가 폼의 모든 질문을 요구해서, 바꾸는 섹션 외에는 지금 순서 그대로 담는다 */
  const orderItems = (changedSectionId: number, changedIds: number[]) => {
    const rest = sections
      .filter((x) => x.id !== changedSectionId)
      .flatMap((x) => questionsOf(x.id).filter((q) => !changedIds.includes(q.id)).map((q) => ({ questionId: q.id, sectionId: x.id })));
    const changed = changedIds.map((questionId) => ({ questionId, sectionId: changedSectionId }));
    const orders = new Map<number, number>();
    return [...rest, ...changed].map((i) => {
      const order = orders.get(i.sectionId) ?? 0;
      orders.set(i.sectionId, order + 1);
      return { ...i, order };
    });
  };

  return {
    form,
    sections,
    questionsOf,
    editable,
    isPending: query.isPending,
    loadError: query.error,
    saving: pending > 0,
    error,
    clearError: () => setError(null),
    conflict,
    dismissConflict: () => setConflict(null),
    reload: refetch,

    history: {
      canUndo: historySize.undo > 0,
      canRedo: historySize.redo > 0,
      undo: async () => {
        const step = undoStack.current.pop();
        if (!step) return;
        bumpHistory();
        await step.undo();
        redoStack.current.push(step);
        bumpHistory();
      },
      redo: async () => {
        const step = redoStack.current.pop();
        if (!step) return;
        bumpHistory();
        await step.redo();
        undoStack.current.push(step);
        bumpHistory();
      },
    },

    updateInfo: async (patch: { title?: string; description?: string | null }) => {
      const before = form && Object.fromEntries(Object.keys(patch).map((k) => [k, (form as Record<string, unknown>)[k]]));
      const send = (p: object) => mutate<FormDetail>("PATCH", `/forms/${formId}`, p, (data) => data);
      const res = await send(patch);
      if (res && before) record({ undo: () => send(before), redo: () => send(patch) });
      return res;
    },

    /** 올려 둔 표지 파일을 폼에 붙이거나(fileId) 떼어 낸다(null) */
    setCover: (fileId: string | null) => mutate<FormDetail>("PATCH", `/forms/${formId}`, { coverFileId: fileId }, (data) => data),

    addSection: (title: string) =>
      // 서버는 만든 항목의 id만 돌려준다. 폼을 다시 받아 화면을 맞춘다
      mutate<{ id: number }>("POST", `/forms/${formId}/sections`, { title, order: nextOrder(form?.sections ?? []) }),
    updateSection: async (id: number, patch: { title?: string; description?: string | null }) => {
      const cur = form?.sections.find((x) => x.id === id);
      const before = cur && Object.fromEntries(Object.keys(patch).map((k) => [k, (cur as Record<string, unknown>)[k]]));
      const send = (p: object) =>
        mutate<Section>("PATCH", `/forms/${formId}/sections/${id}`, p, (s, f) => ({
          ...f,
          sections: f.sections.map((x) => (x.id === id ? s : x)),
        }));
      const res = await send(patch);
      if (res && before) record({ undo: () => send(before), redo: () => send(patch) });
      return res;
    },
    deleteSection: (id: number) => mutate<void>("DELETE", `/forms/${formId}/sections/${id}`, undefined),

    addQuestion: (
      sectionId: number,
      init: { type: QuestionType; title: string } & QuestionPatch,
    ) =>
      mutate<{ id: number }>("POST", `/forms/${formId}/questions`, {
        sectionId,
        required: false,
        order: nextOrder(questionsOf(sectionId)),
        ...init,
      }),
    updateQuestion: async (id: number, patch: QuestionPatch) => {
      const cur = form?.questions.find((x) => x.id === id);
      // 선택지·행은 id까지 되돌린다. id를 빼면 서버가 새로 발급해 분기와 응답 연결이 끊긴다
      const before =
        cur &&
        Object.fromEntries(
          Object.keys(patch).map((k) => {
            const v = (cur as Record<string, unknown>)[k];
            return [k, k === "options" || k === "rows" ? (v as ChoiceInput[]).map(({ id, label }) => ({ id, label })) : v];
          }),
        );
      const send = (p: object) =>
        mutate<Question>("PATCH", `/forms/${formId}/questions/${id}`, p, (q, f) => ({
          ...f,
          questions: f.questions.map((x) => (x.id === id ? q : x)),
        }));
      const res = await send(patch);
      if (res && before) record({ undo: () => send(before), redo: () => send(patch) });
      return res;
    },
    /** 지우고 "되돌리기"를 띄운다. 되돌리면 같은 내용으로 다시 만든다 (분기 규칙은 따라오지 않는다) */
    deleteQuestion: async (id: number) => {
      const q = form?.questions.find((x) => x.id === id);
      let deleted = false;
      await mutate<void>("DELETE", `/forms/${formId}/questions/${id}`, undefined, (_, f) => {
        deleted = true;
        return { ...f, questions: f.questions.filter((x) => x.id !== id) };
      });
      if (!deleted || !q) return;
      toast("질문을 삭제했어요.", {
        action: {
          label: "되돌리기",
          onClick: () => {
            void mutate<{ id: number }>("POST", `/forms/${formId}/questions`, {
              sectionId: q.sectionId,
              order: q.order,
              type: q.type,
              title: q.title,
              description: q.description,
              required: q.required,
              options: q.options.map(({ label }) => ({ label })),
              rows: q.rows.map(({ label }) => ({ label })),
              validation: q.validation,
            });
          },
        },
      });
    },
    duplicateQuestion: (id: number) =>
      mutate<{ id: number }>("POST", `/forms/${formId}/questions/${id}/duplicate`, undefined),

    updateSettings: (patch: Partial<FormSettings>) =>
      mutate<FormSettings>("PATCH", `/forms/${formId}/settings`, patch, (settings, f) => ({ ...f, settings })),
    /** 응답 대상을 저장한다. 폼 revision은 그대로다 */
    setAudience: (audience: Audience) =>
      mutate<{ targetCount: number; snapshotAt: string }>(
        "PUT",
        `/forms/${formId}/audience`,
        audience,
        (_, f) => f,
      ),
    /** 상태를 바꾼다. 서버가 revision을 올리므로 끝나면 폼을 다시 받는다 */
    changeStatus: (body: { action: StatusAction; publishAt?: string }) =>
      mutate<{ status: FormDetail["status"]; version: number | null }>(
        "PATCH",
        `/forms/${formId}/status`,
        body,
      ),

    /** 분기 규칙 전체를 저장한다 (서버가 통째로 바꾼다). 저장됐으면 true */
    saveLogic: async (rules: LogicRule[]) => {
      let saved = false;
      await mutate<void>("PUT", `/forms/${formId}/logic`, { rules }, (_, f) => {
        saved = true;
        return { ...f, logic: rules };
      });
      return saved;
    },

    /** 한 섹션 안에서 질문 순서를 바꾼다. 화면은 먼저 바꾸고 서버에 저장한다 */
    /** 질문을 다른 섹션의 맨 아래로 옮긴다 */
    moveQuestion: (questionId: number, toSectionId: number) => {
      const target = questionsOf(toSectionId).filter((q) => q.id !== questionId);
      const ids = [...target.map((q) => q.id), questionId];
      queryClient.setQueryData<Loaded>(key, (old) =>
        old
          ? {
              ...old,
              form: {
                ...old.form,
                questions: old.form.questions.map((q) =>
                  q.id === questionId ? { ...q, sectionId: toSectionId, order: ids.length - 1 } : q,
                ),
              },
            }
          : old,
      );
      return mutate<void>("PUT", `/forms/${formId}/questions/order`, {
        items: orderItems(toSectionId, ids),
      });
    },
    /** 섹션 순서를 위(-1) 또는 아래(+1)로 한 칸 옮긴다. 서로의 order를 맞바꾼다 */
    moveSection: async (sectionId: number, direction: -1 | 1) => {
      const i = sections.findIndex((x) => x.id === sectionId);
      const other = sections[i + direction];
      if (i < 0 || !other) return;
      const mine = sections[i];
      const swap = (id: number, order: number) =>
        mutate<Section>("PATCH", `/forms/${formId}/sections/${id}`, { order }, (sec, f) => ({
          ...f,
          sections: f.sections.map((x) => (x.id === id ? sec : x)),
        }));
      if (await swap(mine.id, other.order)) await swap(other.id, mine.order);
    },
    reorderQuestions: (sectionId: number, orderedIds: number[]) => {
      queryClient.setQueryData<Loaded>(key, (old) =>
        old
          ? {
              ...old,
              form: {
                ...old.form,
                questions: old.form.questions.map((q) =>
                  q.sectionId === sectionId ? { ...q, order: orderedIds.indexOf(q.id) } : q,
                ),
              },
            }
          : old,
      );
      return mutate<void>("PUT", `/forms/${formId}/questions/order`, {
        items: orderItems(sectionId, orderedIds),
      });
    },
  };
}

export type FormEditor = ReturnType<typeof useFormEditor>;
