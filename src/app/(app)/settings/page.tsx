"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { NotificationSettingsDialog } from "@/components/notification-settings-dialog";
import { toast } from "@/components/ui/toast";
import { discordFailureMessage } from "@/lib/discord";

/** Discord 연동을 마치면 서버가 여기로 돌려보낸다. 알림 설정을 열어 결과를 보여 준다 */
function SettingsDialog() {
  const router = useRouter();
  const result = useSearchParams().get("discord");
  const cancelled = result === "cancelled";
  const failure = result && !cancelled ? discordFailureMessage(result) : undefined;
  useEffect(() => {
    if (cancelled) toast("Discord 연동을 취소했어요");
  }, [cancelled]);
  return <NotificationSettingsDialog open failure={failure} onOpenChange={(open) => !open && router.replace("/")} />;
}

export default function SettingsPage() {
  return (
    <Suspense>
      <SettingsDialog />
    </Suspense>
  );
}
