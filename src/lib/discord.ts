import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

/**
 * Discord 연동과 알림 설정 (피그마 O14, O14-1, O14-2, O7). 서버 API:
 *   GET    /users/me/discord → { linked, linkedAt, inGuild, dmEnabled }. 계정 이름은 주지 않는다
 *   GET    /users/me/discord/authorize → Discord 로그인으로 보내는 리다이렉트 (브라우저를 그대로 이동시킨다)
 *          끝나면 서버가 FRONTEND_URL/settings 로 돌려보낸다. 사용자가 취소하면 ?discord=cancelled 가 붙는다
 *   DELETE /users/me/discord → 204
 *   PATCH  /users/me/notification-settings { inApp?, discordDm? } → { inApp, discordDm }
 */
export type DiscordSettings = {
  status: "NONE" | "LINKED";
  dmEnabled: boolean;
  /** Discord 서버에 들어와 있는지. 확인하지 못하면 null */
  inGuild: boolean | null;
};

type RawDiscord = { linked: boolean; linkedAt: string | null; inGuild: boolean | null; dmEnabled: boolean };

export const DISCORD_CONNECT_URL = "/api/v1/users/me/discord/authorize";

const KEY = ["discord"] as const;

export function useDiscord(enabled: boolean) {
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<DiscordSettings> => {
      const d = await api<RawDiscord>("/users/me/discord");
      return { status: d.linked ? "LINKED" : "NONE", dmEnabled: d.dmEnabled, inGuild: d.inGuild };
    },
    enabled,
    retry: false,
  });
}

export function useSetDm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dmEnabled: boolean) => api<{ discordDm: boolean }>("/users/me/notification-settings", { method: "PATCH", body: { discordDm: dmEnabled } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUnlinkDiscord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/users/me/discord", { method: "DELETE" }),
    onSuccess: () => queryClient.setQueryData<DiscordSettings>(KEY, { status: "NONE", dmEnabled: false, inGuild: null }),
  });
}
