import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

/**
 * Discord 연동과 알림 설정 (피그마 O14, O14-1, O14-2, O7).
 * 서버에 아직 없는 API를 가정한다:
 *   GET    /users/me/discord → { status: "NONE" | "LINKED" | "FAILED", username?, dmEnabled }
 *          (FAILED: 이미 다른 계정에 연동된 Discord 계정으로 연결을 시도한 뒤)
 *   GET    /users/me/discord/connect → Discord 로그인 화면으로 보내는 주소 (브라우저를 그대로 이동시킨다)
 *   PATCH  /users/me/discord { dmEnabled } → 같은 모양
 *   DELETE /users/me/discord → 204
 */
export type DiscordSettings = { status: "NONE" | "LINKED" | "FAILED"; username?: string; dmEnabled: boolean };

export const DISCORD_CONNECT_URL = "/api/v1/users/me/discord/connect";

const KEY = ["discord"] as const;

export function useDiscord(enabled: boolean) {
  return useQuery({ queryKey: KEY, queryFn: () => api<DiscordSettings>("/users/me/discord"), enabled, retry: false });
}

export function useSetDm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dmEnabled: boolean) => api<DiscordSettings>("/users/me/discord", { method: "PATCH", body: { dmEnabled } }),
    onSuccess: (data) => queryClient.setQueryData(KEY, data),
  });
}

export function useUnlinkDiscord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/users/me/discord", { method: "DELETE" }),
    onSuccess: () => queryClient.setQueryData<DiscordSettings>(KEY, { status: "NONE", dmEnabled: false }),
  });
}
