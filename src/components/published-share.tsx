"use client";

import { Download, Maximize2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useShare } from "@/lib/publishing";

/** 피그마 P3 게시 완료의 QR 코드 + 응답 링크. "QR 크게 보기" 창은 디자인에 없어 공통 창으로 띄운다 */
export function PublishedShare({ formId, enabled }: { formId: number; enabled: boolean }) {
  const { data, error } = useShare(formId, enabled);
  const [copied, setCopied] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const copy = async () => {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.url);
      setCopied(true);
      toast("링크를 복사했어요");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("복사하지 못했어요. 링크를 직접 선택해 복사해 주세요");
    }
  };

  return (
    <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
      {data ? (
        // eslint-disable-next-line @next/next/no-img-element -- 서버가 만든 data: URL이라 최적화할 필요가 없다
        <img src={data.qrCodeUrl} alt="응답 링크 QR 코드" className="size-[104px] shrink-0" />
      ) : (
        <div className="size-[104px] shrink-0 rounded-md bg-neutral-bg" aria-hidden />
      )}

      <div className="flex w-full min-w-0 flex-1 flex-col gap-2">
        <h2 className="text-label">응답 링크</h2>
        <div className="flex gap-2">
          <input
            readOnly
            aria-label="응답 링크"
            value={data?.url ?? (error ? "링크를 만들지 못했어요" : "링크를 만드는 중…")}
            onFocus={(e) => e.currentTarget.select()}
            className="h-12 min-w-0 flex-1 rounded-md border border-border-input bg-neutral-bg px-4 text-body outline-none"
          />
          <Button variant="secondary" size="md" disabled={!data} onClick={copy}>
            {copied ? "복사됨" : "링크 복사"}
          </Button>
        </div>
        {data && (
          <div className="flex gap-6 pl-1">
            <Button asChild variant="ghost" size="sm" className="px-0">
              <a href={data.qrCodeUrl} download={`gsm-forms-${formId}-qr.png`}>
                <Download className="size-4" aria-hidden />
                QR 저장
              </a>
            </Button>
            <Button variant="ghost" size="sm" className="px-0" onClick={() => setZoomed(true)}>
              <Maximize2 className="size-4" aria-hidden />
              QR 크게 보기
            </Button>
          </div>
        )}
      </div>

      <Dialog open={zoomed} onOpenChange={setZoomed}>
        <DialogContent>
          <DialogTitle className="h-10 leading-10">QR 코드</DialogTitle>
          <DialogDescription>휴대폰 카메라로 찍으면 바로 열려요.</DialogDescription>
          {/* eslint-disable-next-line @next/next/no-img-element -- 위와 같은 data: URL */}
          {data && <img src={data.qrCodeUrl} alt="응답 링크 QR 코드" className="mx-auto mt-4 aspect-square w-full max-w-[400px]" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
