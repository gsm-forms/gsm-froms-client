"use client";

import * as Popover from "@radix-ui/react-popover";
import { Bell, CalendarClock, CheckCircle2, ClipboardList, Send, Settings, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { NotificationSettingsDialog } from "@/components/notification-settings-dialog";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { useAnswerInvitation, useMarkRead, useNotifications, type AppNotification } from "@/lib/notifications";
import { cn } from "@/lib/utils";

/** 서버가 type을 문자열로 주므로 모르는 값은 종 모양으로 보여준다 */
const ICONS = { invite: UserPlus, remind: Send, deadline: CalendarClock, done: CheckCircle2, closed: ClipboardList, other: Bell };
function iconKey(type: string): keyof typeof ICONS {
  if (type.includes("INVIT") || type.includes("COLLAB")) return "invite";
  if (type.includes("REMIND")) return "remind";
  if (type.includes("DEADLINE")) return "deadline";
  if (type.includes("SUBMIT") || type.includes("APPROV")) return "done";
  if (type.includes("CLOS")) return "closed";
  return "other";
}

/** 방금은 "N분 전", 오늘은 "N시간 전", 그 뒤는 날짜 */
function ago(iso: string, now: number): string {
  const min = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  return formatDateTime(iso).split(" ").slice(0, 2).join(" ");
}

function Item({ n, now, onClose }: { n: AppNotification; now: number; onClose: () => void }) {
  const Icon = ICONS[iconKey(n.type)];
  const answer = useAnswerInvitation();
  const markRead = useMarkRead();
  const body = (
    <>
      <p className="text-body-small leading-5">{n.message}</p>
      {n.createdAt && <p className="mt-1 text-caption text-text-secondary">{ago(n.createdAt, now)}</p>}
    </>
  );
  return (
    <li className="flex gap-3 px-4 py-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-disabled">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        {n.link && !n.invitationId ? (
          <Link
            href={n.link}
            onClick={() => {
              if (!n.read) markRead.mutate([n.id]);
              onClose();
            }}
          >
            {body}
          </Link>
        ) : (
          body
        )}
        {n.invitationId && (
          <div className="mt-3 flex gap-2">
            <Button size="sm" disabled={answer.isPending} onClick={() => answer.mutate({ id: n.invitationId!, accept: true })}>
              수락
            </Button>
            <Button size="sm" variant="secondary" disabled={answer.isPending} onClick={() => answer.mutate({ id: n.invitationId!, accept: false })}>
              거절
            </Button>
          </div>
        )}
      </div>
      {!n.read && <span aria-label="안 읽음" className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" />}
    </li>
  );
}

export function NotificationMenu() {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [settingsOpen, setSettingsOpen] = useState(false);
  // 열 때마다 새로 잡는다. 렌더 중에 Date.now()를 부르지 않기 위해 상태로 둔다
  const [now, setNow] = useState(() => Date.now());
  const { data, error, isPending } = useNotifications();
  const markRead = useMarkRead();

  const unread = data?.filter((n) => !n.read).length ?? 0;
  const shown = filter === "unread" ? data?.filter((n) => !n.read) : data;

  return (
    <>
    <NotificationSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (next) setNow(Date.now());
        setOpen(next);
      }}
    >
      <Popover.Trigger asChild>
        <button type="button" aria-label={unread ? `알림 (안 읽음 ${unread})` : "알림"} className="relative grid size-10 place-items-center rounded-full hover:bg-disabled data-[state=open]:bg-disabled">
          <Bell className="size-6" />
          {unread > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-brand ring-2 ring-surface" />}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} className="z-50 w-[380px] max-w-[calc(100vw-24px)] rounded-2xl bg-surface pb-2 shadow-popover">
          <div className="flex items-center justify-between px-4 pt-4">
            <h2 className="text-label">알림</h2>
            <div className="flex items-center gap-3">
              <button type="button" disabled={unread === 0 || markRead.isPending} onClick={() => markRead.mutate(undefined)} className="text-caption text-text-secondary disabled:text-disabled-text">
                모두 읽음
              </button>
              <button
                type="button"
                aria-label="알림 설정"
                onClick={() => {
                  setOpen(false);
                  setSettingsOpen(true);
                }}
                className="grid size-8 place-items-center rounded-full hover:bg-disabled"
              >
                <Settings className="size-5" />
              </button>
            </div>
          </div>
          <div className="flex gap-2 px-4 pt-3" role="tablist">
            {(
              [
                ["all", `전체 ${data?.length ?? 0}`],
                ["unread", `안 읽음 ${unread}`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={cn("h-10 rounded-full border px-4 text-body-small", filter === key ? "border-text bg-text text-white" : "border-border")}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-2 max-h-[520px] overflow-y-auto pb-2">
            {isPending ? (
              <p className="py-10 text-center text-body-small text-muted">불러오는 중…</p>
            ) : error ? (
              <p className="py-10 text-center text-body-small text-muted">알림을 불러오지 못했어요</p>
            ) : shown && shown.length > 0 ? (
              <ul>
                {shown.map((n) => (
                  <Item key={n.key} n={n} now={now} onClose={() => setOpen(false)} />
                ))}
              </ul>
            ) : (
              <p className="py-10 text-center text-body-small text-muted">{filter === "unread" ? "안 읽은 알림이 없어요" : "알림이 없어요"}</p>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
    </>
  );
}
