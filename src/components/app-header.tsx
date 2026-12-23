import { Bell, Search } from "lucide-react";
import Link from "next/link";

/** 피그마 GSM/App header (높이 64). 로고, 폼 제목 검색, 알림, 계정 */
export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border bg-surface">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-6 px-10 xl:px-0">
        <Link href="/" className="text-wordmark font-bold">
          GSM Forms
        </Link>
        <label className="flex h-10 w-full max-w-[600px] items-center gap-2 rounded-md border border-border-input bg-surface px-3 focus-within:border-brand">
          <Search className="size-5 text-text" />
          <input
            type="search"
            placeholder="폼 제목으로 검색"
            className="w-full bg-transparent text-body-small outline-none placeholder:text-placeholder"
          />
        </label>
        <div className="flex items-center gap-4">
          <button type="button" aria-label="알림" className="relative">
            <Bell className="size-6" />
          </button>
          <button
            type="button"
            aria-label="계정 메뉴"
            className="grid size-8 place-items-center rounded-full bg-disabled text-caption"
          >
            김
          </button>
        </div>
      </div>
    </header>
  );
}
