"use client";

import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { useConfirm } from "@/components/confirm-provider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { formatDateTime, formatDue } from "@/lib/format";
import { errorMessage } from "@/lib/publishing";
import { useAutoNotification, useSendNotification, useSubmissions } from "@/lib/results";

const PREVIEW_ROWS = 5;

const failure = (e: unknown) => (e instanceof ApiError ? e.message : "처리하지 못했어요");

/** 미제출자에게 Discord DM 보내기. 확인을 받고 결과를 토스트로 알린다 (요약 탭과 제출 현황 탭이 함께 쓴다) */
export function useSendReminder(formId: number) {
  const confirm = useConfirm();
  const send = useSendNotification(formId);
  const submissions = useSubmissions(formId);
  const run = async (sendable: number) => {
    // 피그마 O6: 미제출 N명 중 몇 명에게 가는지, 못 받는 사람은 왜인지 먼저 알려 준다
    const notSubmitted = submissions.data?.notSubmittedCount;
    const excluded = notSubmitted !== undefined ? Math.max(0, notSubmitted - sendable) : 0;
    const ok = await confirm({
      title: "미제출자에게 DM을 보낼까요?",
      description:
        (notSubmitted !== undefined
          ? `미제출 ${notSubmitted}명 중 ${sendable}명에게 보내요.${excluded ? ` ${excluded}명은 Discord를 연결하지 않았어요.` : ""}\n`
          : "") + "보내기 직전에 이미 낸 학생은 빼요.",
      confirmLabel: `${sendable}명에게 보내기`,
    });
    if (!ok) return;
    try {
      const r = await send.mutateAsync();
      toast(`${r.willSend}명에게 보내고 있어요. 결과는 보낸 기록에서 볼 수 있어요`);
    } catch (e) {
      toast(failure(e));
    }
  };
  return { run, pending: send.isPending };
}

/** 피그마 GSM/Badge (Dot 스타일, 점 없이 글자만) */
const Badge = ({ children }: { children: string }) => <span className="flex h-7 items-center text-badge text-neutral">{children}</span>;

const card = "rounded-2xl border border-border bg-surface px-5 sm:px-10 py-8";

/** 피그마 V3 결과 · 제출 현황 */
export function SubmissionsTab({ formId }: { formId: number }) {
  const { data, error, isPending } = useSubmissions(formId);
  const reminder = useSendReminder(formId);
  const auto = useAutoNotification(formId);
  const [all, setAll] = useState(false);

  if (isPending) return <p className="py-16 text-center text-body-small text-muted">불러오는 중…</p>;
  if (error instanceof ApiError && error.code === "ROSTER_UNVERIFIED") {
    return (
      <div className="py-16 text-center">
        <p className="text-body font-semibold">학생 명단이 아직 확인되지 않았어요</p>
        <p className="mt-2 text-body-small text-text-secondary">서버에서 학생 명단을 한 번도 동기화하지 못해서 제출 현황을 계산할 수 없어요. 운영자가 명단 동기화를 실행하면 볼 수 있어요.</p>
      </div>
    );
  }
  if (error || !data) return <p className="py-16 text-center text-body-small text-error">{errorMessage(error)}</p>;

  const { roster, notification } = data;
  const missing = data.notSubmitted;
  const missingCount = data.notSubmittedCount;
  const percent = data.targetCount ? Math.round((data.submittedCount / data.targetCount) * 100) : 0;
  const rows = all ? missing : missing.slice(0, PREVIEW_ROWS);

  return (
    <div className="flex flex-col gap-6">
      <section className={`${card} flex items-center justify-between gap-4`}>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h2 className="text-body font-semibold">대상 명단</h2>
            <Badge>{roster.confirmedAt ? "확인됨" : "확인 전"}</Badge>
          </div>
          <p className="text-body-small text-text-secondary">
            {roster.confirmedAt ? `${formatDateTime(roster.confirmedAt)} 기준 ` : ""}
            {roster.count}명
          </p>
        </div>
      </section>

      <section className={`${card} flex flex-col gap-4`}>
        <div className="flex flex-col gap-1">
          <p className="flex items-baseline gap-2">
            <span className="text-body font-semibold text-text-secondary">제출률</span>
            <span className="text-[28px] leading-9 font-bold tracking-[-0.02em]">{percent}%</span>
          </p>
          <p className="text-body text-text-secondary">
            {data.targetCount}명 중 {missingCount}명이 아직 안 냈어요.
          </p>
        </div>
        <div className="flex h-3 gap-0.5" role="progressbar" aria-label="제출률" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          {percent > 0 && <div className="h-full rounded-l-[6px] rounded-r-[2px] bg-text" style={{ width: `${percent}%` }} />}
          {percent < 100 && <div className="h-full flex-1 rounded-l-[2px] rounded-r-[6px] bg-neutral-bg" />}
        </div>
        <div className="flex gap-6 text-[14px] leading-5 font-medium">
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-text" aria-hidden />
            제출 {data.submittedCount}명
          </span>
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full border border-border-input bg-neutral-bg" aria-hidden />
            미제출 {missingCount}명
          </span>
        </div>
      </section>

      <section className={`${card} flex flex-col gap-4`}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-h3">미제출 알림</h2>
            <p className="text-body-small text-text-secondary">
              {missingCount}명 중 {notification.sendable}명에게 보낼 수 있어요.
            </p>
          </div>
          <Button disabled={reminder.pending || notification.sendable === 0} onClick={() => reminder.run(notification.sendable)}>
            {reminder.pending ? "보내는 중…" : "지금 보내기"}
          </Button>
        </div>

        <label className="flex items-center justify-between gap-4 rounded-lg bg-canvas py-4 pr-4 pl-5">
          <span className="flex flex-col gap-0.5">
            <span className="text-label">자동 알림 {notification.auto.enabled ? "예약됨" : "꺼짐"}</span>
            <span className="text-body-small text-text-secondary">
              {notification.auto.enabled && notification.auto.scheduledAt
                ? `${formatDue(notification.auto.scheduledAt)}에 보내요.`
                : "마감 전에 자동으로 보내 줘요."}
            </span>
          </span>
          <Switch checked={notification.auto.enabled} disabled={auto.isPending} onCheckedChange={(v) => auto.mutate(v, { onError: (e) => toast(failure(e)) })} />
        </label>

        <div>
          <h3 className="pb-2 text-label text-text-secondary">보낸 기록</h3>
          {notification.history.length === 0 ? (
            <p className="border-t border-border py-3 text-body-small text-muted">아직 보낸 알림이 없어요</p>
          ) : (
            <ul>
              {notification.history.map((h) => (
                <li key={h.id} className="flex gap-4 border-t border-border py-3 text-body-small">
                  <span className="w-[120px] shrink-0 text-text-secondary">{formatDateTime(h.sentAt)}</span>
                  {h.sent}명 전송, {h.failed}명 실패, {h.excluded}명 제외
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className={`${card} flex flex-col`}>
        <h2 className="pb-3 text-h3">아직 안 낸 학생 {missingCount}명</h2>
        {missing.length === 0 ? (
          <p className="py-6 text-body-small text-muted">
            {missingCount === 0 ? "모두 제출했어요" : "익명 폼은 누가 안 냈는지 볼 수 없어요"}
          </p>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-border text-left text-caption text-muted">
                <th className="py-3 font-medium">이름</th>
                <th className="w-[136px] py-3 font-medium max-sm:w-auto">학번</th>
                <th className="w-[136px] py-3 font-medium max-sm:hidden">반</th>
                <th className="w-[140px] py-3 font-medium max-sm:w-auto">Discord</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="h-14 border-b border-border last:border-b-0">
                  <td className="pr-3 text-[14px] leading-5 font-medium whitespace-nowrap">{s.name}</td>
                  <td className="text-body-small text-text-secondary">{s.studentNumber}</td>
                  <td className="text-body-small text-text-secondary max-sm:hidden">
                    {s.grade}학년 {s.classNum}반
                  </td>
                  <td>
                    {s.discordLinked ? (
                      <Badge>연결됨</Badge>
                    ) : (
                      <span className="flex h-7 items-center gap-1.5 text-badge text-error">
                        <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
                        연결 안 함
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {missing.length > PREVIEW_ROWS && (
          <div className="pt-3">
            <button type="button" className="h-10 pr-4 text-[14px] leading-5 font-medium hover:text-brand" onClick={() => setAll((v) => !v)}>
              {all ? "접기" : `${missing.length}명 모두 보기`}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
