"use client";

import { ArrowLeft, Check, CloudAlert, Loader2 } from "lucide-react";
import Link from "next/link";
import { ShareBox } from "@/components/share-box";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FORM_STATUS_LABEL, type FormStatus } from "@/lib/form-status";
import { useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Props = {
  formId: number;
  active: "questions" | "results" | "settings";
  title: string;
  status: FormStatus;
  saving: boolean;
  hasError: boolean;
};

const tab = "relative flex h-16 items-center px-4 text-body-small font-medium";

/** 피그마 편집기 상단 바: 뒤로, 제목, 저장 상태, 질문/응답/설정 탭, 미리보기, 게시하기 */
export function EditorHeader({ formId, active, title, status, saving, hasError }: Props) {
  const { data: me } = useMe();
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border bg-surface">
      <div className="mx-auto grid h-full max-w-[1200px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" aria-label="홈으로" className="rounded-md p-2 hover:bg-disabled">
            <ArrowLeft className="size-5" />
          </Link>
          <span className="truncate text-body-small font-semibold">{title}</span>
          <span className="shrink-0 rounded-sm bg-disabled px-2 py-0.5 text-caption text-text-secondary">
            {FORM_STATUS_LABEL[status]}
          </span>
          <span
            className={cn("flex shrink-0 items-center gap-1 text-caption", hasError ? "text-error" : "text-muted")}
            aria-live="polite"
          >
            {hasError ? (
              <>
                <CloudAlert className="size-4" /> 저장 실패
              </>
            ) : saving ? (
              <>
                <Loader2 className="size-4 animate-spin" /> 저장 중
              </>
            ) : (
              <>
                <Check className="size-4" /> 저장됨
              </>
            )}
          </span>
        </div>

        <nav className="flex" aria-label="폼 메뉴">
          {(
            [
              ["questions", "질문", `/forms/${formId}`],
              ["results", "응답", `/forms/${formId}/results`],
              ["settings", "설정", `/forms/${formId}/settings`],
            ] as const
          ).map(([key, label, href]) =>
            href ? (
              <Link
                key={key}
                href={href}
                aria-current={active === key ? "page" : undefined}
                className={cn(
                  tab,
                  active === key
                    ? "text-text after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-text"
                    : "text-text-secondary hover:text-text",
                )}
              >
                {label}
              </Link>
            ) : (
              // 응답(결과) 화면은 아직 없다
              <span key={key} className={cn(tab, "cursor-not-allowed text-disabled-text")} title="준비 중">
                {label}
              </span>
            ),
          )}
        </nav>

        <div className="flex items-center justify-end gap-3">
          <Button variant="secondary" size="sm" asChild>
            <Link href={`/forms/${formId}/preview`}>미리보기</Link>
          </Button>
          {status === "SCHEDULED" || status === "PUBLISHED" || status === "PAUSED" ? (
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm">공유하기</Button>
              </DialogTrigger>
              <DialogContent className="max-w-[560px]">
                <div className="mb-6 space-y-2">
                  <DialogTitle>공유하기</DialogTitle>
                  <DialogDescription>링크나 QR을 응답 대상 학생에게 알려 주세요.</DialogDescription>
                </div>
                <ShareBox formId={formId} />
              </DialogContent>
            </Dialog>
          ) : status === "DRAFT" && active === "questions" ? (
            <Button size="sm" asChild>
              <Link href={`/forms/${formId}/settings`}>게시하기</Link>
            </Button>
          ) : null}
          <span className="grid size-8 place-items-center rounded-full bg-disabled text-caption">
            {me?.name?.[0] ?? "?"}
          </span>
        </div>
      </div>
    </header>
  );
}
