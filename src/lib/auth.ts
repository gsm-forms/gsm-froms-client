"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api, ApiError } from "./api";

export type IneligibleReason =
  | "NOT_STUDENT"
  | "WITHDRAWN"
  | "GRADUATED"
  | "PENDING"
  | "MISSING_STUDENT_INFO";

/** GET /users/me */
export type Profile = {
  id: number;
  name: string | null;
  studentNumber: number | null;
  grade: number | null;
  classNum: number | null;
  eligible: boolean;
  ineligibleReason: IneligibleReason | null;
  syncedAt: string;
  discordLinked: boolean;
  /** 서버가 아직 주지 않는 값이다. 있으면 계정 메뉴에 보여 준다 (피그마 A1) */
  email?: string | null;
};

export const ME_KEY = ["me"] as const;

/** 로그인한 사용자. 로그인 안 했으면 error가 401 ApiError */
export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: () => api<Profile>("/users/me"),
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export const isUnauthorized = (error: unknown) =>
  error instanceof ApiError && error.status === 401;

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: () => api<void>("/auth/logout", { method: "POST" }),
    onSettled: () => {
      queryClient.clear();
      router.replace("/login");
    },
  });
}
