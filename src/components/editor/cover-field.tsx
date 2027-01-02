"use client";

import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/api";

// 피그마 E10·E11: 폼 맨 위 표지. 없으면 "표지 추가", 있으면 558×140 이미지에 "바꾸기"/"삭제".
// 서버 API: POST /forms/:id/cover (multipart, 필드 file) → { fileId, url } 로 올린 뒤,
// PATCH /forms/:id { coverFileId } 로 폼에 붙인다. 떼어 낼 때는 coverFileId: null. 올린 파일은 붙이기 전까지 폼에 보이지 않는다.
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

export function CoverField({
  formId,
  coverUrl,
  editable,
  setCover,
}: {
  formId: number;
  coverUrl?: string | null;
  editable: boolean;
  setCover: (fileId: string | null) => Promise<unknown>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      const data = await api<{ fileId: string; url: string }>(`/forms/${formId}/cover`, { method: "POST", body });
      await setCover(data.fileId);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "표지를 올리지 못했어요.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await setCover(null);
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
    <div className="flex flex-col items-start pb-1">
      {picker}
      <Button variant="ghost" size="sm" className="pr-4 pl-0" disabled={busy} onClick={() => input.current?.click()}>
        <Plus className="size-4" strokeWidth={2.6} />
        {busy ? "올리는 중…" : "표지 추가"}
      </Button>
      {error && <p className="text-body-small text-error">{error}</p>}
    </div>
  );
}
