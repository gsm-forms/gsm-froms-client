"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/api";
import type { FormDetail } from "@/lib/form-types";

// 피그마 E10·E11: 폼 맨 위 표지. 없으면 "표지 추가", 있으면 558×140 이미지에 "바꾸기"/"삭제".
// 서버에 아직 없는 API를 가정한다: POST /forms/:id/cover (multipart, 필드 file) → { coverUrl }, DELETE /forms/:id/cover.
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

export function CoverField({ formId, coverUrl, editable }: { formId: number; coverUrl?: string | null; editable: boolean }) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setCover = (url: string | null) =>
    queryClient.setQueryData<{ form: FormDetail; etag: string | null }>(["form", formId], (old) =>
      old ? { ...old, form: { ...old.form, coverUrl: url } } : old,
    );

  const upload = async (file: File) => {
    if (!ACCEPT.includes(file.type)) {
      setError("JPG, PNG, WEBP 파일만 올릴 수 있어요.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const data = await api<{ coverUrl: string }>(`/forms/${formId}/cover`, { method: "POST", body });
      setCover(data.coverUrl);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "표지를 올리지 못했어요.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api<void>(`/forms/${formId}/cover`, { method: "DELETE" });
      setCover(null);
      setError(null);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "표지를 지우지 못했어요");
    } finally {
      setBusy(false);
    }
  };

  const picker = (
    <input
      ref={input}
      type="file"
      accept={ACCEPT.join(",")}
      hidden
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) void upload(file);
      }}
    />
  );

  if (coverUrl) {
    return (
      <div
        role="img"
        aria-label="폼 표지"
        className="relative mb-4 h-[140px] w-full overflow-hidden rounded-lg bg-neutral-bg bg-cover bg-center"
        style={{ backgroundImage: `url("${coverUrl}")` }}
      >
        {editable && (
          <div className="absolute right-3 bottom-3 flex gap-2">
            {picker}
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => input.current?.click()}>
              바꾸기
            </Button>
            <Button variant="secondary" size="sm" disabled={busy} onClick={remove}>
              삭제
            </Button>
          </div>
        )}
      </div>
    );
  }
  if (!editable) return null;
  return (
    <div className="flex flex-col items-start">
      {picker}
      <Button variant="ghost" size="sm" className="-ml-3" disabled={busy} onClick={() => input.current?.click()}>
        <Plus className="size-4" />
        {busy ? "올리는 중…" : "표지 추가"}
      </Button>
      {error && <p className="text-body-small text-error">{error}</p>}
    </div>
  );
}
