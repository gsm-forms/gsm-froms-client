"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

/**
 * 알림·편집자 초대 API (서버 기준).
 *   GET   /notifications?page&size          → { id, type, title, body, link, read, createdAt }[] (최신순)
 *   PATCH /notifications/:id/read           → 한 개 읽음
 *   POST  /notifications/read-all           → 모두 읽음
 *   GET   /invitations                      → 받은 편집자 초대 { id, formId, formTitle, invitedBy, role }[]
 *   POST  /invitations/:id/accept|decline   → 초대에 답한다
 * 초대는 알림이 아니라 따로 내려와서 화면에서는 알림 맨 위에 합쳐 보여준다.
 */
export type AppNotification = {
  /** 알림은 "n-3", 초대는 "i-9" */
  key: string;
  id: number;
  type: string;
  title: string;
  message: string;
  /** 눌렀을 때 갈 앱 안 경로 */
  link: string | null;
  createdAt: string | null;
  read: boolean;
  /** 아직 답하지 않은 초대 */
  invitationId?: number | null;
};

type RawNotification = { id: number; type: string; title: string; body: string; link: string | null; read: boolean; createdAt: string };
type RawInvitation = { id: number; formId: number; formTitle: string; invitedBy: string | null; role: "EDITOR" | "RESULT_MANAGER" | "VIEWER" };

const ROLE: Record<RawInvitation["role"], string> = { EDITOR: "편집자", RESULT_MANAGER: "결과 관리자", VIEWER: "조회자" };

const KEY = ["notifications"] as const;

export const useNotifications = () =>
  useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<AppNotification[]> => {
      const [list, invitations] = await Promise.all([
        api<RawNotification[]>("/notifications", { query: { size: 50 } }),
        api<RawInvitation[]>("/invitations").catch(() => [] as RawInvitation[]),
      ]);
      const invites: AppNotification[] = invitations.map((i) => ({
        key: `i-${i.id}`,
        id: i.id,
        type: "INVITED",
        title: "편집자 초대",
        message: `${i.invitedBy ?? "폼 소유자"}님이 ‘${i.formTitle}’ 폼에 ${ROLE[i.role]}로 초대했어요.`,
        link: null,
        createdAt: null,
        read: false,
        invitationId: i.id,
      }));
      const items: AppNotification[] = list.map((n) => ({
        key: `n-${n.id}`,
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.body,
        link: n.link && n.link.startsWith("/") ? n.link : null,
        createdAt: n.createdAt,
        read: n.read,
      }));
      return [...invites, ...items];
    },
    retry: false,
    staleTime: 60_000,
  });

/** id를 주면 그 알림만, 없으면 모두 읽음으로 바꾼다 */
export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids?: number[]) => {
      if (ids) await Promise.all(ids.map((id) => api<void>(`/notifications/${id}/read`, { method: "PATCH" })));
      else await api<void>("/notifications/read-all", { method: "POST" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useAnswerInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accept }: { id: number; accept: boolean }) => api<unknown>(`/invitations/${id}/${accept ? "accept" : "decline"}`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
      queryClient.invalidateQueries({ queryKey: ["forms"] });
    },
  });
}
