"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormRunner, StatusNotice } from "@/components/runner/form-runner";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { INELIGIBLE_MESSAGE, useRefreshProfile, useRespondForm, useSubmitResponse } from "@/lib/respond";

/** 응답할 수 없을 때의 안내. 서버가 상태 코드로 이유를 알려 준다 (피그마 R8, R13, R14, R16) */
function unavailable(error: unknown) {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 404) return { title: "폼을 찾을 수 없어요", body: "링크를 보낸 사람에게 주소를 확인해 주세요." };
  if (status === 410) return { title: "이미 마감된 폼이에요", body: "응답을 받는 기간이 끝났어요." };
  if (status === 423) return { title: "아직 응답을 받지 않아요", body: "만든 사람이 응답을 열면 응답할 수 있어요." };
  if (status === 403) return { title: "이 폼의 응답 대상이 아니에요", body: "대상이 맞다면 만든 사람에게 문의해 주세요." };
  return { title: "폼을 불러오지 못했어요", body: error instanceof ApiError ? error.message : "잠시 뒤 다시 시도해 주세요." };
}

export default function RespondPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const { data: me } = useMe();
  const refresh = useRefreshProfile();
  const eligible = me?.eligible ?? false;
  const { data: form, error, isPending } = useRespondForm(formId, eligible);
  const submit = useSubmitResponse(formId, form?.version ?? 0);

  if (!me) return <div className="min-h-dvh" aria-busy="true" />;

  if (!me.eligible) {
    return (
      <StatusNotice
        title="이 폼에는 응답할 수 없어요"
        body={me.ineligibleReason ? INELIGIBLE_MESSAGE[me.ineligibleReason] : undefined}
        action={
          <>
            <Button variant="secondary" disabled={refresh.isPending} onClick={() => refresh.mutate()}>
              {refresh.isPending ? "불러오는 중…" : "내 정보 새로 불러오기"}
            </Button>
            <Button asChild>
              <Link href="/">홈으로</Link>
            </Button>
          </>
        }
      />
    );
  }

  if (isPending) return <div className="min-h-dvh" aria-busy="true" />;
  if (error || !form) return <StatusNotice {...unavailable(error)} />;

  if (form.submitted && !submit.isSuccess) {
    return <StatusNotice headerTitle={form.title} title="이미 응답했어요" body="이 폼은 한 번만 제출할 수 있어요." />;
  }

  return (
    <FormRunner
      mode="respond"
      form={form}
      submitError={submit.error instanceof ApiError ? submit.error.message : submit.error ? "제출하지 못했어요. 잠시 뒤 다시 시도해 주세요" : null}
      onSubmit={(answers) => submit.mutateAsync(answers)}
    />
  );
}
