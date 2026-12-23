"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormRunner } from "@/components/runner/form-runner";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { INELIGIBLE_MESSAGE, useRefreshProfile, useRespondForm, useSubmitResponse } from "@/lib/respond";

const ANONYMITY_LABEL = { NAMED: "실명 응답", CREATOR_ANONYMOUS: "제작자에게 익명", UNLINKED: "익명 응답" } as const;

function Notice({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-6 text-center">
      <div className="max-w-[420px] space-y-4">
        <p className="text-h2 font-semibold">{title}</p>
        {body && <p className="text-body-small text-text-secondary">{body}</p>}
        <div className="flex justify-center gap-3">{action}</div>
      </div>
    </div>
  );
}

export default function RespondPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const { data: me } = useMe();
  const refresh = useRefreshProfile();
  const eligible = me?.eligible ?? false;
  const { data: form, error, isPending } = useRespondForm(formId, eligible);
  const submit = useSubmitResponse(formId);

  if (!me) return <div className="min-h-dvh" aria-busy="true" />;

  if (!me.eligible) {
    return (
      <Notice
        title="이 폼에는 응답할 수 없어요"
        body={me.ineligibleReason ? INELIGIBLE_MESSAGE[me.ineligibleReason] : undefined}
        action={
          <>
            <Button variant="secondary" disabled={refresh.isPending} onClick={() => refresh.mutate()}>
              {refresh.isPending ? "불러오는 중…" : "내 정보 새로 불러오기"}
            </Button>
            <Button asChild variant="ghost">
              <Link href="/">홈으로</Link>
            </Button>
          </>
        }
      />
    );
  }

  if (isPending) return <div className="min-h-dvh" aria-busy="true" />;
  if (error || !form) {
    const status = error instanceof ApiError ? error.status : 0;
    return (
      <Notice
        title={status === 404 ? "폼을 찾을 수 없어요" : status === 403 ? "응답 대상이 아니에요" : "폼을 불러오지 못했어요"}
        body={error instanceof ApiError && status !== 404 ? error.message : "링크가 맞는지, 아직 게시되지 않았거나 마감되지 않았는지 확인해 주세요"}
        action={
          <Button asChild variant="secondary">
            <Link href="/">홈으로</Link>
          </Button>
        }
      />
    );
  }

  if (form.submittedAt && !form.allowEdit) {
    return (
      <Notice
        title="이미 응답했어요"
        body="이 폼은 제출한 뒤에 고칠 수 없어요"
        action={
          <Button asChild variant="secondary">
            <Link href="/">홈으로</Link>
          </Button>
        }
      />
    );
  }

  return (
    <FormRunner
      mode="respond"
      form={form}
      topRight={<span className="rounded-sm bg-disabled px-2 py-1 text-caption text-text-secondary">{ANONYMITY_LABEL[form.anonymity]}</span>}
      submitError={submit.error instanceof ApiError ? submit.error.message : submit.error ? "제출하지 못했어요. 잠시 뒤 다시 시도해 주세요" : null}
      onSubmit={(answers) => submit.mutateAsync(answers)}
      doneNote={form.allowEdit ? "마감 전까지는 다시 열어 고칠 수 있어요" : undefined}
    />
  );
}
