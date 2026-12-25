"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/logo";
import { AccountMenu } from "@/components/account-menu";
import { NotificationMenu } from "@/components/notification-menu";

/** 피그마 GSM/App header (높이 64). 로고, 폼 제목 검색, 알림, 계정 */
export function AppHeader() {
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
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
