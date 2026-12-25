"use client";

import { useState } from "react";
import { useConfirm } from "@/components/confirm-provider";
import { NotificationSettingsDialog } from "@/components/notification-settings-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogout, useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";

/**
 * 피그마 GSM/Account: 이름 첫 글자 동그라미를 누르면 이름, 학년 반 번호, 이메일과 알림 설정, 로그아웃이 뜬다.
 * 홈 헤더와 편집기 헤더가 같이 쓴다.
 */
export function AccountMenu({ className, small = false }: { className?: string; small?: boolean }) {
  const { data: me } = useMe();
  const logout = useLogout();
  const confirm = useConfirm();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <>
      <NotificationSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="계정 메뉴" className={cn("group grid size-10 place-items-center rounded-full", className)}>
          <span
            className={cn(
              "grid size-8 place-items-center rounded-full bg-neutral-bg text-text-secondary group-data-[state=open]:ring-2 group-data-[state=open]:ring-brand",
              small ? "text-caption" : "text-label",
            )}
          >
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
          <DropdownMenuItem
            danger
            className="px-4 text-[14px] leading-5 font-medium"
            onSelect={async () => {
              // 디자인에는 없지만 실수로 누르면 입력 중이던 것을 잃을 수 있어서 한 번 묻는다
              const ok = await confirm({ title: "로그아웃할까요?", description: "다시 들어오려면 DataGSM으로 로그인해야 해요.", confirmLabel: "로그아웃", danger: true });
              if (ok) logout.mutate();
            }}
          >
            로그아웃
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
