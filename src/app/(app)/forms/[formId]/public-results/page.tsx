"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, RunnerHeader, StatusNotice } from "@/components/runner/form-runner";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { formatDate, formatDateTimeWeek } from "@/lib/format";
import { usePublicResults, type PublicQuestion } from "@/lib/public-results";

function Bars({ q }: { q: PublicQuestion }) {
  const top = Math.max(...(q.bars ?? []).map((b) => b.percent));
  return (
    <ul className="mt-5 flex flex-col gap-4">
      {q.bars!.map((b) => (
        <li key={b.label}>
          <div className="flex items-center justify-between gap-3 text-body-small">
            <span className="flex items-center gap-2">
              {b.label}
              {b.mine && <span className="rounded-full bg-tint px-2 py-0.5 text-caption text-brand-pressed">내 답</span>}
            </span>
            <span className="text-caption text-text-secondary">{Math.round(b.percent)}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-neutral-bg">
            <div
              className={b.percent === top ? "h-full rounded-full bg-text" : "h-full rounded-full bg-border-strong"}
              style={{ width: `${b.percent}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** 피그마 R20 공개 결과, R21 결과 공개 전 */
export default function PublicResultsPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const { data, error, isPending } = usePublicResults(formId);

  if (isPending) return <div className="min-h-dvh" aria-busy="true" />;

  if (error || !data) {
    const status = error instanceof ApiError ? error.status : 0;
    if (status === 423 || (error instanceof ApiError && error.code === "RESULT_NOT_PUBLIC")) {
      const publicAt = error instanceof ApiError ? (error.details as { publicAt?: string; title?: string } | undefined) : undefined;
      return (
        <StatusNotice
          headerTitle={publicAt?.title ?? ""}
          title="결과는 마감 뒤에 공개돼요"
          body={publicAt?.publicAt ? `${formatDateTimeWeek(publicAt.publicAt)} 마감 후에 볼 수 있어요.` : undefined}
          extra={
            publicAt?.title && publicAt.publicAt ? (
              <dl className="mt-6 space-y-3 rounded-lg bg-neutral-bg px-5 py-4 text-left">
                <div className="flex justify-between gap-4">
                  <dt className="text-body-small text-text-secondary">폼</dt>
                  <dd className="text-body-small font-medium">{publicAt.title}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-body-small text-text-secondary">공개 시점</dt>
                  <dd className="text-body-small font-medium">{formatDateTimeWeek(publicAt.publicAt)} 이후</dd>
                </div>
              </dl>
            ) : null
          }
          action={
            <Button asChild>
              <Link href={`/forms/${formId}/submission`}>내 제출 보기</Link>
            </Button>
          }
        />
      );
    }
    return <StatusNotice title={status === 404 ? "결과를 찾을 수 없어요" : "결과를 불러오지 못했어요"} body={error instanceof ApiError ? error.message : undefined} />;
  }

  return (
    <div className="min-h-dvh bg-canvas pb-16">
      <RunnerHeader title={data.title} />
      <main className="mx-auto flex max-w-[752px] flex-col gap-4 px-4 pt-6">
        <Card>
          <p className="text-caption text-text-secondary">공개 결과</p>
          <h1 className="mt-2 text-h1">{data.title}</h1>
          <p className="mt-3 text-body text-text-secondary">
            {data.responseCount}명 응답{data.closeAt && ` · ${formatDate(data.closeAt)} 마감 기준`}
          </p>
        </Card>

        {data.questions.map((q) => (
          <Card key={q.id}>
            <h2 className="text-h3">{q.title}</h2>
            <p className="mt-2 text-body-small text-text-secondary">
              {q.answerCount}명 응답{q.average !== undefined && `, 평균 ${q.average.toFixed(1)}점`}
            </p>
            {q.bars && !q.hidden ? (
              <Bars q={q} />
            ) : (
              <div className="mt-5 grid h-28 place-items-center rounded-lg bg-canvas text-body-small text-text-secondary">
                {q.hidden === "TOO_FEW" ? "응답이 5명 미만이라 숨겼어요." : "글 답변은 공개하지 않아요."}
              </div>
            )}
          </Card>
        ))}
        <p className="mt-2 text-center text-body-small text-text-secondary">글 답변은 공개하지 않아요.</p>
      </main>
    </div>
  );
}
