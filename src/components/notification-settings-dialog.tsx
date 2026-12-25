"use client";

import { useConfirm } from "@/components/confirm-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { DISCORD_CONNECT_URL, useDiscord, useSetDm, useUnlinkDiscord } from "@/lib/discord";

/** 피그마 O14·O14-1·O14-2 알림 설정, O7 연동 해제 확인 */
export function NotificationSettingsDialog({ open, onOpenChange, failure }: { open: boolean; onOpenChange: (open: boolean) => void; /** 방금 연동에 실패했으면 그 안내 */ failure?: string }) {
  const confirm = useConfirm();
  const { data, error, isPending } = useDiscord(open);
  const setDm = useSetDm();
  const unlink = useUnlinkDiscord();

  const linked = data?.status === "LINKED";
  const connect = () => window.location.assign(DISCORD_CONNECT_URL);

  const disconnect = async () => {
    const ok = await confirm({
      title: "Discord 연동을 해제할까요?",
      description: "해제하면 미제출 알림 DM을 받을 수 없어요.",
      confirmLabel: "삭제하기",
      danger: true,
    });
    if (!ok) return;
    try {
      await unlink.mutateAsync();
      toast("Discord 연동을 해제했어요");
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "연동을 해제하지 못했어요");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px]">
        <DialogTitle className="h-10 leading-10">알림 설정</DialogTitle>
        <DialogDescription className="sr-only">Discord 연동과 미제출 알림 설정</DialogDescription>

        <div className="mt-4" aria-busy={isPending}>
          <h3 className="text-label">Discord 연결</h3>
          {error ? (
            <p className="mt-3 text-body-small text-error">{error instanceof ApiError ? error.message : "연동 상태를 불러오지 못했어요"}</p>
          ) : isPending ? (
            <p className="mt-3 text-body-small text-text-secondary">불러오는 중…</p>
          ) : (
            <>
              {failure ? (
                <p role="alert" className="mt-3 rounded-lg bg-error-bg px-4 py-3 text-body-small whitespace-pre-line text-error">
                  {failure}
                </p>
              ) : (
                <p className="mt-3 text-body-small text-text-secondary">
                  {linked ? "Discord 계정과 연동됐어요." : "안 낸 폼이 있으면 마감 전에 DM으로 알려드려요."}
                </p>
              )}
              {linked && data.inGuild === false && (
                <p role="alert" className="mt-3 rounded-lg bg-error-bg px-4 py-3 text-body-small text-error">
                  GSM Forms Discord 서버에 아직 들어오지 않았어요. 서버에 들어와야 DM을 받을 수 있어요.
                </p>
              )}
              <div className="mt-4">
                {linked ? (
                  <Button variant="secondary" size="sm" disabled={unlink.isPending} onClick={disconnect}>
                    연동 해제
                  </Button>
                ) : (
                  <Button size="sm" onClick={connect}>{failure ? "다시 연결" : "연결하기"}</Button>
                )}
              </div>
            </>
          )}
        </div>

        <hr className="my-5 border-border" />
        <label className="flex h-10 w-fit items-center gap-3">
          <Switch
            checked={linked && data.dmEnabled}
            disabled={!linked || setDm.isPending}
            onCheckedChange={(v) =>
              setDm.mutate(v, { onError: (e) => toast(e instanceof ApiError ? e.message : "설정을 바꾸지 못했어요") })
            }
          />
          <span className={linked ? "text-body-small" : "text-body-small text-disabled-text"}>미제출 폼 DM 받기</span>
        </label>
        {!linked && <p className="pl-[52px] text-body-small text-text-secondary">Discord를 연동하면 켤 수 있어요.</p>}
      </DialogContent>
    </Dialog>
  );
}
