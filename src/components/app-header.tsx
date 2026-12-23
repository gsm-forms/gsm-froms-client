"use client";

import { LogOut, Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/logo";
import { NotificationMenu } from "@/components/notification-menu";
import { useLogout, useMe } from "@/lib/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** 피그마 GSM/App header (높이 64). 로고, 폼 제목 검색, 알림, 계정 */
export function AppHeader() {
  const { data: me } = useMe();
  const logout = useLogout();
  const router = useRouter();
  const keyword = useSearchParams().get("keyword") ?? "";

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border bg-surface">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-6 px-10 xl:px-0">
        <Link href="/" aria-label="GSM Forms 홈">
          <Logo />
        </Link>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const q = String(new FormData(e.currentTarget).get("keyword") ?? "").trim();
            router.push(q ? `/?keyword=${encodeURIComponent(q)}` : "/");
          }}
          className="flex h-10 w-full max-w-[600px] items-center gap-2 rounded-md border border-border-input bg-surface px-3 focus-within:border-brand"
        >
          <Search className="size-5 text-text" />
          <input
            type="search"
            name="keyword"
            key={keyword}
            defaultValue={keyword}
            placeholder="폼 제목으로 검색"
            className="w-full bg-transparent text-body-small outline-none placeholder:text-placeholder"
          />
        </form>
        <div className="flex items-center gap-4">
          <NotificationMenu />
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="계정 메뉴"
              className="grid size-8 place-items-center rounded-full bg-disabled text-caption"
            >
              {me?.name?.[0] ?? "?"}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {me && (
                <div className="px-3 py-2 text-body-small">
                  <p className="font-semibold">{me.name ?? "이름 없음"}</p>
                  {me.grade && me.classNum && me.studentNumber && (
                    <p className="text-text-secondary">
                      {me.grade}학년 {me.classNum}반 {me.studentNumber}번
                    </p>
                  )}
                </div>
              )}
              <DropdownMenuItem className="gap-2" onSelect={() => logout.mutate()}>
                <LogOut className="size-4" />
                로그아웃
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
