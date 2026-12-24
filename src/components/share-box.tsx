"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { useFormEditor } from "@/lib/editor";
import { useShare } from "@/lib/publishing";
import { useSubmissions } from "@/lib/results";

/** 피그마 O16 공유하기: 응답 링크, QR 코드, 제출할 수 있는 사람. 게시(예약 포함) 중인 폼에서만 쓴다 */
export function ShareBox({ formId }: { formId: number }) {
  const { data, error } = useShare(formId, true);
  const targetCount = useSubmissions(formId).data?.targetCount;
  // 홈 검색에 보이기 = 공개 범위(목록에 표시). 설정 화면의 "공개 범위"와 같은 값이다
  const editor = useFormEditor(formId);
  const listed = editor.form?.settings.visibility === "LISTED";
  const [copied, setCopied] = useState(false);
  if (error) return <p className="text-body-small text-muted">공유 링크를 만들지 못했어요</p>;
  if (!data) return <p className="text-body-small text-muted">링크를 만드는 중…</p>;
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h3 className="text-label">응답 링크</h3>
        <div className="mt-2 flex gap-2">
          <input
            readOnly
            value={data.url}
            aria-label="응답 링크"
            onFocus={(e) => e.currentTarget.select()}
            className="h-12 min-w-0 flex-1 rounded-md border border-border-input bg-neutral-bg px-4 text-body outline-none"
          />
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
            {copied ? "복사됨" : "링크 복사"}
          </Button>
        </div>
      </section>

      <section className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- 서버가 만든 data: URL이라 최적화할 필요가 없다 */}
        <img src={data.qrCodeUrl} alt="응답 링크 QR 코드" className="size-48 shrink-0 rounded-xl border border-border bg-surface p-2" />
        <div>
          <h3 className="text-label">QR 코드</h3>
          <p className="mt-1 text-body-small text-text-secondary">휴대폰 카메라로 찍으면 바로 열려요.</p>
          <Button asChild variant="secondary" size="sm" className="mt-4">
            <a href={data.qrCodeUrl} download={`gsm-forms-${formId}-qr.png`}>
              QR 이미지 저장
            </a>
          </Button>
        </div>
      </section>

      {editor.form && (
        <section className="flex items-center justify-between gap-4 border-t border-border pt-6">
          <div>
            <h3 className="text-label">홈 검색에 보이기</h3>
            <p className="mt-0.5 text-body-small text-text-secondary">끄면 링크를 받은 사람만 열 수 있어요.</p>
          </div>
          <Switch
            aria-label="홈 검색에 보이기"
            checked={listed}
            disabled={editor.form.role !== "OWNER" && editor.form.role !== "EDITOR"}
            onCheckedChange={async (on) => {
              try {
                await editor.updateSettings({ visibility: on ? "LISTED" : "LINK" });
              } catch (e) {
                toast(e instanceof ApiError ? e.message : "공개 범위를 바꾸지 못했어요");
              }
            }}
          />
        </section>
      )}

      {targetCount !== undefined && (
        <section className={editor.form ? "flex items-center justify-between gap-4" : "flex items-center justify-between gap-4 border-t border-border pt-6"}>
          <div>
            <h3 className="text-label">제출할 수 있는 사람</h3>
            <p className="mt-0.5 text-body-small text-text-secondary">링크를 받아도 응답 대상만 제출할 수 있어요.</p>
          </div>
          <span className="shrink-0 text-label">{targetCount}명</span>
        </section>
      )}
    </div>
  );
}
