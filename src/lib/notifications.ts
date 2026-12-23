"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

/**
 * 알림 API.
 * 서버에 아직 알림 API가 없어서 아래 계약은 프론트가 가정한 것이다.
 * 서버가 정해지면 이 파일만 고치면 된다.
 *
 *   GET  /notifications                 → Notification[] (최신순)
 *   POST /notifications/read            → body { ids?: number[] } 없으면 모두 읽음, 204
 *   POST /invitations/:id/accept|reject → 편집자 초대에 답한다, 204
 */
export type NotificationType =
  | "INVITED" // 편집자로 초대받음 (invitationId와 함께)
  | "INVITE_ACCEPTED"
  | "REMINDER_SENT" // 미제출 알림을 보냄
  | "DEADLINE" // 곧 마감
  | "SUBMITTED" // 내 응답이 접수됨
  | "CLOSED"; // 폼이 마감됨

export type AppNotification = {
  id: number;
  type: NotificationType;
  message: string;
  /** 어느 폼에 대한 알림인지 */
  formId: number | null;
  createdAt: string;
  read: boolean;
  /** type이 INVITED이고 아직 답하지 않았을 때 */
  invitationId?: number | null;
};

const KEY = ["notifications"] as const;

export const useNotifications = () =>
  useQuery({
    queryKey: KEY,
    queryFn: () => api<AppNotification[]>("/notifications"),
    retry: false,
    staleTime: 60_000,
  });

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids?: number[]) => api<void>("/notifications/read", { method: "POST", body: ids ? { ids } : {} }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useAnswerInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accept }: { id: number; accept: boolean }) =>
      api<void>(`/invitations/${id}/${accept ? "accept" : "reject"}`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
      queryClient.invalidateQueries({ queryKey: ["forms"] });
    },
  });
}
