"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/confirm-provider";
import { EditorHeader } from "@/components/editor/editor-header";
import { ResponsesTab } from "@/components/results/responses-tab";
import { SubmissionsTab } from "@/components/results/submissions-tab";
import { SummaryTab } from "@/components/results/summary-tab";
import { Button } from "@/components/ui/button";
import { PillTabsList, PillTabsTrigger, Tabs, TabsContent } from "@/components/ui/tabs";
import { ApiError } from "@/lib/api";
import { useFormEditor } from "@/lib/editor";
import { formatDue } from "@/lib/format";
import { exportUrl, useResultSummary, useSubmissions } from "@/lib/results";

export default function ResultsPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const editor = useFormEditor(formId);
  const confirm = useConfirm();
  const { form } = editor;
  const initialTab = useSearchParams().get("tab");
  const [tab, setTab] = useState(initialTab === "summary" || initialTab === "responses" ? initialTab : "submissions");
  // 탭 옆 숫자. 쿼리는 각 탭과 같은 키라서 한 번만 불러온다
  const summary = useResultSummary(formId).data;
  const submissions = useSubmissions(formId).data;

  if (editor.isPending) return <div className="min-h-dvh" aria-busy="true" />;
  if (!form) {
    const notFound = editor.loadError instanceof ApiError && editor.loadError.status === 404;
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div className="space-y-4">
          <p className="text-h3">{notFound ? "폼을 찾을 수 없어요" : "폼을 불러오지 못했어요"}</p>
          <Link href="/" className="text-label text-brand hover:text-brand-hover">
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const closeAt = form.settings.closeAt;
  const subtitle = [
    submissions ? `대상 ${submissions.targetCount}명` : null,
    closeAt ? `${formatDue(closeAt)} 마감` : null,
  ]
    .filter(Boolean)
    .join(", ");

  // 피그마 V1~V4: 본문 1200, 위 여백 24, 카드 사이 24
  return (
    <div className="min-h-dvh bg-canvas">
      <EditorHeader formId={form.id} active="results" title={form.title} status={form.status} saving={editor.saving} hasError={!!editor.error} responseCount={summary?.responseCount} />
      <main className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-10 pt-6 pb-20">
        <div className="flex min-h-10 items-center justify-between gap-4">
          <p className="text-body-small text-text-secondary">{subtitle}</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              // 피그마 O5: 내려받기 전에 확인한다. 서버는 CSV 파일을 준다
              const count = summary?.responseCount;
              const ok = await confirm({
                title: "응답을 내보낼까요?",
                description: `${count !== undefined ? `응답 ${count}개를` : "응답을"} CSV 파일로 내려받아요.\n다운로드 기록이 남아요.`,
                confirmLabel: "내려받기",
              });
              if (!ok) return;
              const a = document.createElement("a");
              a.href = exportUrl(form.id);
              a.download = "";
              a.click();
            }}
          >
            내보내기
          </Button>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-6">
          <PillTabsList>
            <PillTabsTrigger value="summary">요약</PillTabsTrigger>
            <PillTabsTrigger value="responses" count={summary?.responseCount}>
              개별 응답
            </PillTabsTrigger>
            <PillTabsTrigger value="submissions" count={submissions?.notSubmitted.length}>
              제출 현황
            </PillTabsTrigger>
          </PillTabsList>
          <TabsContent value="summary">
            <SummaryTab editor={editor} formId={form.id} onShowSubmissions={() => setTab("submissions")} />
          </TabsContent>
          <TabsContent value="responses">
            <ResponsesTab editor={editor} formId={form.id} />
          </TabsContent>
          <TabsContent value="submissions">
            <SubmissionsTab formId={form.id} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
