"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/logo";
import { useConfirm } from "@/components/confirm-provider";
import { NotificationMenu } from "@/components/notification-menu";
import { NotificationSettingsDialog } from "@/components/notification-settings-dialog";
import { useLogout, useMe } from "@/lib/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** 피그마 GSM/App header (높이 64). 로고, 폼 제목 검색, 알림, 계정 */
export function AppHeader() {
  const { data: me } = useMe();
  const logout = useLogout();
  const confirm = useConfirm();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const router = useRouter();
  const keyword = useSearchParams().get("keyword") ?? "";

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border bg-surface">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:gap-6 sm:px-10">
        <Link href="/" aria-label="GSM Forms 홈" className="flex h-10 shrink-0 items-center lg:w-[240px]">
          <Logo textClassName="max-[479px]:sr-only" />
        </Link>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const q = String(new FormData(e.currentTarget).get("keyword") ?? "").trim();
            router.push(q ? `/?keyword=${encodeURIComponent(q)}` : "/");
          }}
          className="flex h-10 min-w-0 flex-1 sm:min-w-[240px] items-center gap-2 rounded-md border border-border-input bg-surface pl-3 focus-within:border-brand max-w-[600px]"
        >
          <Search className="size-5 text-text" />
          <input
            type="search"
            name="keyword"
            key={keyword}
            defaultValue={keyword}
            placeholder="폼 제목으로 검색"
            className="w-full bg-transparent text-body-small outline-none placeholder:text-text-secondary"
          />
        </form>
        <div className="flex h-10 shrink-0 items-center justify-end gap-1 sm:gap-3 lg:w-[240px]">
          <NotificationMenu />
          <NotificationSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="계정 메뉴"
              className="group grid size-10 place-items-center rounded-full"
            >
              <span className="grid size-8 place-items-center rounded-full bg-neutral-bg text-label text-text-secondary group-data-[state=open]:ring-2 group-data-[state=open]:ring-brand">
                {me?.name?.[0] ?? "?"}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="flex w-60 flex-col gap-1 rounded-xl p-2">
              {me && (
                <>
                  {/* 피그마 A1: 이름(14 SemiBold), 학년 반 번호와 이메일(12, muted), 구분선, 알림 설정(보조 글자색), 로그아웃(빨강) */}
                  <div className="flex flex-col gap-0.5 px-4 py-3">
                    <p className="text-label">{me.name ?? "이름 없음"}</p>
                    {me.grade && me.classNum && me.studentNumber && (
                      <p className="text-caption text-muted">
                        {me.grade}학년 {me.classNum}반 {me.studentNumber % 100}번
                      </p>
                    )}
                    {me.email && <p className="text-caption text-muted">{me.email}</p>}
                  </div>
                  <DropdownMenuSeparator className="my-0" />
                </>
              )}
              <DropdownMenuItem className="px-4 text-[14px] leading-5 font-medium text-text-secondary" onSelect={() => setSettingsOpen(true)}>
                알림 설정
              </DropdownMenuItem>
              <DropdownMenuItem danger className="px-4 text-[14px] leading-5 font-medium" onSelect={async () => {
                  // 디자인에는 없지만 실수로 누르면 입력 중이던 것을 잃을 수 있어서 한 번 묻는다
                  const ok = await confirm({ title: "로그아웃할까요?", description: "다시 들어오려면 DataGSM으로 로그인해야 해요.", confirmLabel: "로그아웃", danger: true });
                  if (ok) logout.mutate();
                }}>
                로그아웃
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
