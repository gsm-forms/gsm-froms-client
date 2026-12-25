"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { useConfirm } from "@/components/confirm-provider";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { formatAnswer, visibleQuestions } from "@/lib/answers";
import { formatDateTime } from "@/lib/format";
import { seatHint, useOptionSeats } from "@/lib/capacity";
import { useCancelSubmission, useMySubmission } from "@/lib/my-submission";

/** 피그마 R6 내 제출 · 상세 */
export default function MySubmissionPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const router = useRouter();
  const confirm = useConfirm();
  const { data, error, isPending } = useMySubmission(formId);
  const cancel = useCancelSubmission(formId);
  // 정원이 있는 선택지를 골랐다면 확정인지 대기인지 알려 준다 (취소한 제출은 자리가 없다)
  const { data: seats } = useOptionSeats(formId, !!data && data.status !== "CANCELLED");

  const shell = (children: React.ReactNode) => (
    <div className="min-h-dvh bg-canvas">
      <AppHeader />
      <main className="mx-auto flex max-w-[752px] flex-col gap-6 px-4 py-10">{children}</main>
    </div>
  );

  if (isPending) return <div className="min-h-dvh" aria-busy="true" />;
  if (error || !data) {
    const notFound = error instanceof ApiError && error.status === 404;
    return shell(
      <div className="rounded-2xl border border-border bg-surface px-5 sm:px-10 py-10 text-center">
        <h1 className="text-h2">{notFound ? "제출한 내용이 없어요" : "내 제출을 불러오지 못했어요"}</h1>
        <p className="mt-2 text-body-small text-text-secondary">
          {notFound ? "이 폼에 제출하면 여기서 볼 수 있어요." : error instanceof ApiError ? error.message : "잠시 뒤 다시 시도해 주세요."}
        </p>
        <Button asChild className="mt-6">
          <Link href="/">홈으로</Link>
        </Button>
      </div>,
    );
  }

  const answers = data.answers;
  const sections = [...data.sections].sort((a, b) => a.order - b.order);
  const shown = sections.flatMap((s) =>
    visibleQuestions(
      data.questions.filter((q) => q.sectionId === s.id).sort((a, b) => a.order - b.order),
      data.logic,
      answers as never,
    ),
  );

  const application = data.kind === "APPLICATION";
  const cancelled = data.status === "CANCELLED";
  // 신청 폼은 취소해도 기록이 남고, 마감 전에는 다시 신청할 수 있다 (피그마 R10, R11, O13)
  const receipt = application && data.receipt ? `접수 번호 ${data.receipt}. ` : "";
  const subtitle = cancelled
    ? `${data.cancelledAt ? formatDateTime(data.cancelledAt) : ""}에 취소했어요. 마감 전까지 다시 신청할 수 있어요.`
    : data.canEdit
      ? data.editableUntil
        ? `${receipt}${formatDateTime(data.editableUntil)}까지 ${application ? "고치거나 취소할" : "수정할"} 수 있어요.`
        : receipt || null
      : data.editLocked && data.canCancel
        ? `${receipt}제출한 뒤에는 답변을 고칠 수 없는 폼이에요.`
        : receipt || null;

  const mySeats = Object.values(seats ?? {}).flatMap((seat) => {
    const hint = seat.mine ? seatHint(seat) : null;
    if (!hint) return [];
    const label = data.questions.flatMap((q) => q.options).find((o) => o.id === seat.optionId)?.label ?? "선택한 항목";
    return [{ key: seat.optionId, label, text: hint.text, waiting: seat.mine?.status === "WAITING" }];
  });

  const remove = async () => {
    const ok = await confirm({
      title: application ? "신청을 취소할까요?" : "제출을 취소할까요?",
      description: application ? "마감 전에는 다시 신청할 수 있어요." : "만든 사람에게 내 답변이 보이지 않게 돼요.\n마감 전까지 다시 제출할 수 있어요.",
      confirmLabel: "삭제하기",
      danger: true,
    });
    if (!ok) return;
    try {
      await cancel.mutateAsync();
      toast(application ? "신청을 취소했어요" : "제출을 취소했어요");
      router.replace(application ? `/forms/${formId}/submission` : "/");
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "제출을 취소하지 못했어요");
    }
  };

  return shell(
    <>
      <section className="rounded-2xl border border-border bg-surface px-5 sm:px-10 py-8">
        <div className="flex items-center gap-3">
          <h1 className="min-w-0 text-h2 break-keep">{data.title}</h1>
          <span className="shrink-0 whitespace-nowrap rounded-full bg-neutral-bg px-2.5 py-1 text-caption">{cancelled ? "취소됨" : application ? "접수됨" : "제출됨"}</span>
        </div>
        {subtitle && <p className="mt-2 text-body-small text-text-secondary">{subtitle}</p>}
        {mySeats.length > 0 && (
          <div className="mt-4 rounded-lg bg-tint px-4 py-3 text-body-small">
            {mySeats.map((s) => (
              <p key={s.key}>
                <span className="font-medium">{s.label}</span> · {s.text}
              </p>
            ))}
            {mySeats.some((s) => s.waiting) && <p className="mt-1 text-text-secondary">자리가 나면 순서대로 자동으로 확정돼요.</p>}
          </div>
        )}
        {data.contentMissing && (
          <p className="mt-2 text-body-small text-text-secondary">마감된 폼은 질문 내용을 불러올 수 없어서 질문 번호로 보여드려요.</p>
        )}
        <dl className="mt-6 divide-y divide-border border-y border-border">
          {shown.map((q) => (
            <div key={q.id} className="flex flex-col gap-1 py-5">
              <dt className="text-caption text-text-secondary">{q.title}</dt>
              <dd className="text-body whitespace-pre-wrap">{formatAnswer(q, answers[q.id])}</dd>
            </div>
          ))}
        </dl>
        <div className={`mt-6 flex flex-wrap items-center gap-3 ${cancelled ? "justify-start" : "justify-between"}`}>
          {cancelled || !data.canCancel ? null : (
            <Button variant="secondary" className="text-error" disabled={cancel.isPending} onClick={remove}>
              {application ? "신청 취소" : "제출 취소"}
            </Button>
          )}
          <div className="flex gap-2">
            {data.resultsPublic && (
              <Button asChild variant="secondary">
                <Link href={`/forms/${formId}/public-results`}>공개 결과 보기</Link>
              </Button>
            )}
            {cancelled ? (
              <Button asChild>
                <Link href={`/forms/${formId}/respond`}>다시 신청</Link>
              </Button>
            ) : (
              data.canEdit && (
                <Button asChild>
                  <Link href={`/forms/${formId}/respond?edit=1`}>답변 수정</Link>
                </Button>
              )
            )}
          </div>
        </div>
      </section>

      {data.history.length > 0 && (
        <section className="rounded-2xl border border-border bg-surface px-5 sm:px-10 py-8">
          <h2 className="text-h3">변경 기록</h2>
          <ul className="mt-4 divide-y divide-border border-t border-border">
            {data.history.map((h) => (
              <li key={h.at} className="flex gap-8 py-4 text-body-small">
                <span className="w-[120px] shrink-0 text-text-secondary">{formatDateTime(h.at)}</span>
                <span>{h.summary}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>,
  );
}
