"use client";

import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useSendReminder } from "@/components/results/submissions-tab";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { useFormEditor } from "@/lib/editor";
import { formatDue } from "@/lib/format";
import { useShare } from "@/lib/publishing";
import { useSubmissions } from "@/lib/results";

/** 피그마 P3 게시 완료: 게시(또는 예약) 직후 설정 화면에서 넘어온다 */
export default function PublishedPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const { form, isPending, loadError } = useFormEditor(formId);
  const { data: me } = useMe();
  const live = form?.status === "PUBLISHED" || form?.status === "SCHEDULED";
  const share = useShare(formId, live);
  const submissions = useSubmissions(formId);
  const reminder = useSendReminder(formId);
  const [copied, setCopied] = useState(false);

  if (isPending) return <div className="min-h-dvh" aria-busy="true" />;
  if (!form) {
    const missing = loadError instanceof ApiError && loadError.status === 404;
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div className="space-y-4">
          <p className="text-h3">{missing ? "폼을 찾을 수 없어요" : "폼을 불러오지 못했어요"}</p>
          <Link href="/" className="text-label text-brand hover:text-brand-hover">
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const scheduled = form.status === "SCHEDULED";
  const { openAt, closeAt } = form.settings;
  const target = submissions.data?.targetCount;
  const sendable = submissions.data?.notification.sendable ?? 0;
  const subtitle = scheduled
    ? openAt
      ? `${formatDue(openAt)}에 게시돼요.`
      : undefined
    : `${target !== undefined ? `${target}명이 ` : ""}${closeAt ? `${formatDue(closeAt)}까지 응답해요.` : "마감 없이 응답을 받아요."}`;

  const copy = async () => {
    if (!share.data) return;
    try {
      await navigator.clipboard.writeText(share.data.url);
      setCopied(true);
      toast("링크를 복사했어요");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("복사하지 못했어요. 링크를 직접 선택해 복사해 주세요");
    }
  };

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[1248px] items-center gap-4 px-6">
          <Link href={`/forms/${formId}/settings`} aria-label="설정으로 돌아가기" className="grid size-10 place-items-center rounded-md hover:bg-disabled">
            <ArrowLeft className="size-5" />
          </Link>
          <span className="min-w-0 flex-1 truncate text-body-small">{form.title}</span>
          <span className="grid size-8 place-items-center rounded-full bg-neutral-bg text-label text-text-secondary">{me?.name?.[0] ?? "?"}</span>
        </div>
      </header>

      <main className="mx-auto mt-10 max-w-[592px] px-4 pb-16 sm:mt-[205px]">
        <div className="rounded-2xl border border-border bg-surface px-5 py-8 sm:px-10 sm:py-10">
          <Image src="/logo-mark.png" alt="" width={48} height={48} className="mx-auto" />
          <h1 className="mt-6 text-center text-h1">{scheduled ? "게시를 예약했어요" : "게시했어요"}</h1>
          {subtitle && <p className="mt-2 text-center text-body-small text-text-secondary">{subtitle}</p>}

          <h2 className="mt-6 text-label">응답 링크</h2>
          <div className="mt-2 flex gap-2">
            <input
              readOnly
              aria-label="응답 링크"
              value={share.data?.url ?? (share.error ? "링크를 만들지 못했어요" : "링크를 만드는 중…")}
              onFocus={(e) => e.currentTarget.select()}
              className="h-12 min-w-0 flex-1 rounded-md border border-border-input bg-neutral-bg px-4 text-body outline-none"
            />
            <Button variant="secondary" size="md" disabled={!share.data} onClick={copy}>
              {copied ? "복사됨" : "링크 복사"}
            </Button>
          </div>

          {!scheduled && (
            <>
              <hr className="mt-6 border-border" />
              <div className="mt-6 flex items-center justify-between gap-4">
                <div>
                  <p className="text-label">응답 대상에게 알리기</p>
                  <p className="mt-0.5 text-body-small text-text-secondary">Discord DM으로 링크를 보내요.</p>
                </div>
                <Button variant="secondary" size="md" disabled={reminder.pending || sendable === 0} onClick={() => reminder.run(sendable)}>
                  알림 보내기
                </Button>
              </div>
            </>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button asChild variant="secondary">
              <Link href={`/forms/${formId}`}>편집기로 돌아가기</Link>
            </Button>
            <Button asChild>
              <Link href={`/forms/${formId}/results`}>응답 보러 가기</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
