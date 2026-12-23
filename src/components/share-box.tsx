"use client";

import { useState } from "react";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useShare } from "@/lib/publishing";

/** 응답 링크와 QR. 게시(예약 포함) 중인 폼에서만 쓴다 */
export function ShareBox({ formId }: { formId: number }) {
  const { data, error } = useShare(formId, true);
  const [copied, setCopied] = useState(false);
  if (error) return <p className="text-body-small text-muted">공유 링크를 만들지 못했어요</p>;
  if (!data) return <p className="text-body-small text-muted">링크를 만드는 중…</p>;
  return (
    <div className="flex flex-col gap-6 sm:flex-row">
      {/* eslint-disable-next-line @next/next/no-img-element -- 서버가 만든 data: URL이라 최적화할 필요가 없다 */}
      <img src={data.qrCodeUrl} alt="응답 링크 QR 코드" className="size-40 rounded-md border border-border" />
      <div className="min-w-0 flex-1 space-y-3">
        <p className="text-body-small text-text-secondary">이 링크로 응답을 받아요</p>
        <div className="flex gap-2">
          <Input readOnly value={data.url} aria-label="응답 링크" onFocus={(e) => e.currentTarget.select()} />
          <Button
            type="button"
            variant="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(data.url);
                setCopied(true);
                toast("링크를 복사했어요");
                setTimeout(() => setCopied(false), 2000);
              } catch {
                // 클립보드를 쓸 수 없는 환경이면 입력창에서 직접 복사한다
                toast("복사하지 못했어요. 링크를 직접 선택해 복사해 주세요");
              }
            }}
          >
            {copied ? "복사됨" : "복사"}
          </Button>
        </div>
      </div>
    </div>
  );
}
