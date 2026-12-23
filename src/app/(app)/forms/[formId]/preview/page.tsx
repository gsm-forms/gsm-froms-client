"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormRunner } from "@/components/runner/form-runner";
import { Button } from "@/components/ui/button";
import { useFormEditor } from "@/lib/editor";

/** 응답자가 보는 화면을 그대로 써 본다. 아무것도 제출되지 않는다 */
export default function PreviewPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const { form, isPending } = useFormEditor(formId);

  if (isPending) return <div className="min-h-dvh" aria-busy="true" />;
  if (!form) {
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div className="space-y-4">
          <p className="text-h3">폼을 불러오지 못했어요</p>
          <Link href="/" className="text-label text-brand hover:text-brand-hover">
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }
  return (
    <FormRunner
      mode="preview"
      form={form}
      topRight={
        <>
          <span className="rounded-sm bg-accent px-2 py-1 text-caption font-medium text-brand">미리보기</span>
          <Button asChild size="sm" variant="secondary">
            <Link href={`/forms/${form.id}`}>편집으로</Link>
          </Button>
        </>
      }
    />
  );
}
