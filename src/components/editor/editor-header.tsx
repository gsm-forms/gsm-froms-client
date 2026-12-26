"use client";

import { ArrowLeft, CloudAlert, CloudCheck, Eye, Loader2, Redo2, TriangleAlert, Undo2 } from "lucide-react";
import Link from "next/link";
import { AccountMenu } from "@/components/account-menu";
import { ShareBox } from "@/components/share-box";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { FormStatus } from "@/lib/form-status";
import { useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Props = {
  formId: number;
  /** 없으면 탭을 숨긴다(초안의 게시 설정 화면) */
  active?: "questions" | "results" | "settings";
  /** 뒤로 가기 주소. 기본은 홈 */
  backHref?: string;
  title: string;
  status: FormStatus;
  saving: boolean;
  hasError: boolean;
  /** 저장 버튼을 눌러야 하는 변경이 남아 있다 (자동 저장이 아닌 설정 화면) */
  unsaved?: boolean;
  /** 다른 편집자와 수정이 겹쳐 고르는 중 (피그마 E9) */
  conflict?: boolean;
  /** 응답 탭 옆 숫자. 모르면 숨긴다 */
  responseCount?: number;
  /** 조회자 보기: 탭, 미리보기, 공유하기를 숨긴다 */
  viewer?: boolean;
  /** 질문 편집 화면의 실행 취소/다시 실행 (피그마 E1) */
  history?: { canUndo: boolean; canRedo: boolean; undo: () => void; redo: () => void };
};

/**
 * 피그마 GSM/Editor header: 뒤로 · 제목과 저장 상태 | 질문/응답/설정 밑줄 탭(가운데) | 미리보기 · 공유하기 · 계정.
 * 저장 상태는 구름 아이콘과 글자(저장됨·저장 중·저장 실패)로 보여 준다. 응답 화면과 초안 게시 설정(탭 없음)에서는 숨긴다 (피그마 V1, P1).
 */
export function EditorHeader({ formId, active, backHref = "/", title, status, saving, hasError, unsaved, conflict, responseCount, viewer, history }: Props) {
  const { data: me } = useMe();
  // 조회자는 질문/설정으로 갈 수 없어서 탭, 미리보기, 공유하기를 숨긴다 (피그마 V5)
  const tabs = !!active && !viewer;
  const sharing = !viewer && (status === "SCHEDULED" || status === "PUBLISHED" || status === "PAUSED");
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface px-3 sm:px-10 md:h-16">
      {/* 좁은 화면에서는 탭이 두 번째 줄로 내려간다 */}
      <div className="relative mx-auto flex min-h-14 max-w-[1200px] flex-wrap items-center justify-between gap-x-4 md:h-full md:flex-nowrap">
        <div className="flex min-w-0 flex-1 items-center gap-3 md:flex-none">
          <Link href={backHref} aria-label="뒤로 가기" className="grid size-10 shrink-0 place-items-center rounded-md hover:bg-disabled">
            <ArrowLeft className="size-5" />
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-label">{title}</span>
            {(active === "questions" || active === "settings" || unsaved) && (
              <span
                className={cn("flex shrink-0 items-center gap-1.5 text-caption", hasError ? "text-error" : conflict || unsaved ? "text-warning" : "text-muted")}
                aria-live="polite"
              >
                {conflict ? (
                  <>
                    <TriangleAlert className="size-5" /> <span className="max-sm:sr-only">수정이 겹쳤어요</span>
                  </>
                ) : hasError ? (
                  <>
                    <CloudAlert className="size-5" /> <span className="max-sm:sr-only">저장 실패</span>
                  </>
                ) : saving ? (
                  <>
                    <Loader2 className="size-5 animate-spin" /> <span className="max-sm:sr-only">저장 중</span>
                  </>
                ) : unsaved ? (
                  <>
                    <CloudAlert className="size-5" aria-hidden /> <span className="max-sm:sr-only">저장 안 됨</span>
                  </>
                ) : (
                  <>
                    <CloudCheck className="size-5" aria-hidden /> <span className="max-sm:sr-only">저장됨</span>
                  </>
                )}
              </span>
            )}
            {history && active === "questions" && (
              <div className="ml-1 hidden shrink-0 items-center xl:flex">
                <button
                  type="button"
                  aria-label="실행 취소"
                  title="실행 취소"
                  disabled={!history.canUndo}
                  onClick={history.undo}
                  className="grid size-10 place-items-center rounded-md hover:bg-disabled disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <Undo2 className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label="다시 실행"
                  title="다시 실행"
                  disabled={!history.canRedo}
                  onClick={history.redo}
                  className="grid size-10 place-items-center rounded-md hover:bg-disabled disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <Redo2 className="size-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {tabs && (
          <nav className="order-last flex w-full items-end justify-center gap-6 md:absolute md:bottom-[-1px] md:left-1/2 md:order-none md:w-auto md:-translate-x-1/2" aria-label="폼 메뉴">
            {(
              [
                ["questions", "질문", `/forms/${formId}`],
                ["results", "응답", `/forms/${formId}/results`],
                ["settings", "설정", `/forms/${formId}/settings`],
              ] as const
            ).map(([key, label, href]) => (
              <Link
                key={key}
                href={href}
                aria-current={active === key ? "page" : undefined}
                className={cn(
                  "flex h-12 min-w-10 items-center justify-center gap-1.5 border-b px-1 text-[14px] leading-5",
                  active === key
                    ? "border-text font-semibold text-text"
                    : "border-transparent font-medium text-text-secondary hover:text-text",
                )}
              >
                {label}
                {key === "results" && responseCount !== undefined && (
                  <span className="text-caption font-medium text-text-secondary">{responseCount}</span>
                )}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {tabs && (
            <Button variant="secondary" size="sm" asChild>
              <Link href={`/forms/${formId}/preview`} aria-label="미리보기" className="max-sm:px-2.5">
                <Eye className="size-5 sm:hidden" aria-hidden />
                <span className="max-sm:hidden">미리보기</span>
              </Link>
            </Button>
          )}
          {sharing ? (
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="secondary" size="sm">
                  공유하기
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[600px]">
                <div className="mb-6 pr-12">
                  <DialogTitle>공유하기</DialogTitle>
                  <DialogDescription className="truncate">{title}</DialogDescription>
                </div>
                <ShareBox formId={formId} />
              </DialogContent>
            </Dialog>
          ) : !viewer && status === "DRAFT" && active === "questions" ? (
            <Button size="sm" asChild>
              <Link href={`/forms/${formId}/settings`}>게시하기</Link>
            </Button>
          ) : null}
          <AccountMenu small className="ml-1 max-sm:hidden" />
        </div>
      </div>
    </header>
  );
}
