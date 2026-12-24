"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/logo";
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const router = useRouter();
  const keyword = useSearchParams().get("keyword") ?? "";

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border bg-surface">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:gap-6 sm:px-10">
        <Link href="/" aria-label="GSM Forms 홈" className="flex h-10 shrink-0 items-center md:w-[240px]">
          <Logo />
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
        <div className="flex h-10 shrink-0 items-center justify-end gap-1 sm:gap-3 md:w-[240px]">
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
            <DropdownMenuContent align="end" className="w-60 rounded-xl p-0 pb-2">
              {me && (
                <>
                  {/* 피그마 A1: 이름, 학년 반 번호, 구분선, 메뉴 */}
                  <div className="flex flex-col gap-0.5 px-6 pt-5 pb-3.5">
                    <p className="text-body-small font-medium">{me.name ?? "이름 없음"}</p>
                    {me.grade && me.classNum && me.studentNumber && (
                      <p className="text-caption text-text-secondary">
                        {me.grade}학년 {me.classNum}반 {me.studentNumber % 100}번
                      </p>
                    )}
                    {me.email && <p className="text-caption text-text-secondary">{me.email}</p>}
                  </div>
                  <DropdownMenuSeparator className="mx-2 my-0" />
                </>
              )}
              <div className="px-2 pt-0.5">
                <DropdownMenuItem className="h-11 px-4" onSelect={() => setSettingsOpen(true)}>
                  알림 설정
                </DropdownMenuItem>
                <DropdownMenuItem className="h-11 px-4" onSelect={() => logout.mutate()}>
                  로그아웃
                </DropdownMenuItem>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
