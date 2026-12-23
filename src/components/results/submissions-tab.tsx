"use client";

import { useState } from "react";
import { useConfirm } from "@/components/confirm-provider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { errorMessage } from "@/lib/publishing";
import { useAutoNotification, useSendNotification, useSubmissions } from "@/lib/results";

const PREVIEW_ROWS = 5;

export function SubmissionsTab({ formId }: { formId: number }) {
  const { data, error, isPending } = useSubmissions(formId);
  const confirm = useConfirm();
  const send = useSendNotification(formId);
  const auto = useAutoNotification(formId);
  const [all, setAll] = useState(false);
  const [sentNote, setSentNote] = useState<string | null>(null);

  if (isPending) return <p className="py-16 text-center text-body-small text-muted">불러오는 중…</p>;
  if (error || !data) return <p className="py-16 text-center text-body-small text-error">{errorMessage(error)}</p>;

  const { roster, notification } = data;
  const missing = data.notSubmitted;
  const percent = data.targetCount ? Math.round((data.submittedCount / data.targetCount) * 100) : 0;
  const rows = all ? missing : missing.slice(0, PREVIEW_ROWS);
  const problem = [send.error, auto.error].find(Boolean);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-border bg-surface p-8">
        <h2 className="text-body font-semibold">
          대상 명단 <span className="ml-1 text-caption font-normal text-muted">{roster.confirmedAt ? "확인됨" : "확인 전"}</span>
        </h2>
        <p className="mt-1 text-body-small text-text-secondary">
          {roster.confirmedAt ? `${formatDateTime(roster.confirmedAt)} 기준 ` : ""}
          {roster.count}명
        </p>
      </section>

      <section className="rounded-lg border border-border bg-surface p-8">
        <p className="text-body-small text-text-secondary">
          제출률 <span className="ml-1 text-h1 font-bold text-text">{percent}%</span>
        </p>
        <p className="mt-1 text-body-small">
          {data.targetCount}명 중 {missing.length}명이 아직 안 냈어요.
        </p>
        <div className="mt-4 h-3 rounded-full bg-disabled" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-text" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-3 flex gap-5 text-caption">
          <span>● 제출 {data.submittedCount}명</span>
          <span className="text-text-secondary">○ 미제출 {missing.length}명</span>
        </p>
      </section>

      <section className="rounded-lg border border-border bg-surface p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-body font-semibold">미제출 알림</h2>
            <p className="mt-1 text-body-small text-text-secondary">
              {missing.length}명 중 {notification.sendable}명에게 보낼 수 있어요. Discord를 연동한 학생에게만 DM이 가요.
            </p>
          </div>
          <Button
            disabled={send.isPending || notification.sendable === 0}
            onClick={async () => {
              const ok = await confirm({
                title: `${notification.sendable}명에게 알림을 보낼까요?`,
                description: "Discord를 연동한 미제출 학생에게 DM이 가요. 연동하지 않은 학생은 제외돼요.",
                confirmLabel: "보내기",
              });
              if (!ok) return;
              const r = await send.mutateAsync().catch(() => null);
              setSentNote(r ? `${r.sent}명에게 보냈어요${r.failed ? `, ${r.failed}명은 실패했어요` : ""}` : null);
            }}
          >
            {send.isPending ? "보내는 중…" : "지금 보내기"}
          </Button>
        </div>
        {sentNote && <p className="mt-3 text-body-small text-success">{sentNote}</p>}
        {problem && <p role="alert" className="mt-3 text-body-small text-error">{problem instanceof ApiError ? problem.message : "처리하지 못했어요"}</p>}

        <label className="mt-5 flex items-center justify-between gap-4 rounded-md bg-canvas px-5 py-4">
          <span>
            <span className="block text-body-small font-semibold">자동 알림 {notification.auto.enabled ? "예약됨" : "꺼짐"}</span>
            <span className="block text-caption text-text-secondary">
              {notification.auto.enabled && notification.auto.scheduledAt ? `${formatDateTime(notification.auto.scheduledAt)}에 보내요` : "마감 전에 자동으로 보내 줘요"}
            </span>
          </span>
          <Switch checked={notification.auto.enabled} disabled={auto.isPending} onCheckedChange={(v) => auto.mutate(v)} />
        </label>

        <h3 className="mt-6 text-caption text-muted">보낸 기록</h3>
        {notification.history.length === 0 ? (
          <p className="mt-2 text-body-small text-muted">아직 보낸 알림이 없어요</p>
        ) : (
          <ul className="mt-2 divide-y divide-border border-t border-border">
            {notification.history.map((h) => (
              <li key={h.id} className="flex gap-8 py-3 text-body-small">
                <span className="w-32 shrink-0 text-text-secondary">{formatDateTime(h.sentAt)}</span>
                {h.sent}명 전송, {h.failed}명 실패, {h.excluded}명 제외
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-border bg-surface p-8">
        <h2 className="text-body font-semibold">아직 안 낸 학생 {missing.length}명</h2>
        {missing.length === 0 ? (
          <p className="mt-4 text-body-small text-muted">모두 제출했어요</p>
        ) : (
          <table className="mt-4 w-full text-body-small">
            <thead>
              <tr className="text-left text-caption text-muted">
                <th className="pb-2 font-normal">이름</th>
                <th className="pb-2 font-normal">학번</th>
                <th className="pb-2 font-normal">반</th>
                <th className="pb-2 font-normal">Discord</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="border-t border-border">
                  <td className="py-3">{s.name}</td>
                  <td className="py-3">{s.studentNumber}</td>
                  <td className="py-3">
                    {s.grade}학년 {s.classNum}반
                  </td>
                  <td className="py-3 text-caption font-medium">{s.discordLinked ? "연결됨" : "연결 안 함"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {missing.length > PREVIEW_ROWS && (
          <button type="button" className="mt-4 text-body-small font-semibold hover:text-brand" onClick={() => setAll((v) => !v)}>
            {all ? "접기" : `${missing.length}명 모두 보기`}
          </button>
        )}
      </section>
    </div>
  );
}
