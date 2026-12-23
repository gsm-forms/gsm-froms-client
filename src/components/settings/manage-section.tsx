"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/confirm-provider";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { SettingsSection } from "./fields";

/** 폼 관리: 삭제. 복제와 템플릿 저장은 서버 API가 없어 넣지 않았다 */
export function ManageSection({ formId, title }: { formId: number; title: string }) {
  const confirm = useConfirm();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    const ok = await confirm({
      title: "이 폼을 삭제할까요?",
      description: `“${title}”과 응답이 모두 지워지고 되돌릴 수 없어요.`,
      confirmLabel: "삭제",
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    setError(null);
    try {
      await api<void>(`/forms/${formId}`, { method: "DELETE" });
      queryClient.removeQueries({ queryKey: ["form", formId] });
      await queryClient.invalidateQueries({ queryKey: ["forms"] });
      router.replace("/");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "삭제하지 못했어요");
      setBusy(false);
    }
  };

  return (
    <SettingsSection title="폼 관리">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-body-small font-semibold">폼 삭제</p>
          <p className="text-caption text-text-secondary">응답도 함께 지워지고 되돌릴 수 없어요.</p>
        </div>
        <Button variant="danger" disabled={busy} onClick={remove}>
          {busy ? "삭제하는 중…" : "삭제"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-body-small text-error">
          {error}
        </p>
      )}
    </SettingsSection>
  );
}
