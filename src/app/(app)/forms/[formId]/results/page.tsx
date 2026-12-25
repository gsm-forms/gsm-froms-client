"use client";

import { FormLoadError } from "@/components/form-load-error";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/confirm-provider";
import { EditorHeader } from "@/components/editor/editor-header";
import { ApplicationsTab } from "@/components/results/applications-tab";
import { ResponsesTab } from "@/components/results/responses-tab";
import { SubmissionsTab } from "@/components/results/submissions-tab";
import { SummaryTab } from "@/components/results/summary-tab";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { PillTabsList, PillTabsTrigger, Tabs, TabsContent } from "@/components/ui/tabs";
import { usePendingCount } from "@/lib/applications";
import { useFormEditor } from "@/lib/editor";
import { formatDateTimeWeek } from "@/lib/format";
import { requestExport, useResultSummary, useSubmissions } from "@/lib/results";

export default function ResultsPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const editor = useFormEditor(formId);
  const confirm = useConfirm();
  const { form } = editor;
  const initialTab = useSearchParams().get("tab");
  const [tab, setTab] = useState(initialTab === "summary" || initialTab === "responses" || initialTab === "applications" ? initialTab : "submissions");
  // 탭 옆 숫자. 쿼리는 각 탭과 같은 키라서 한 번만 불러온다
  const summary = useResultSummary(formId).data;
  const submissions = useSubmissions(formId).data;
  const pending = usePendingCount(formId).data;

  if (editor.isPending) return <div className="min-h-dvh" aria-busy="true" />;
  if (!form) {
    return <FormLoadError error={editor.loadError} what="결과" />;
  }

  const viewer = form.role === "VIEWER";
  const closeAt = form.settings.closeAt;
  const subtitle = [
    submissions ? `대상 ${submissions.targetCount}명` : null,
    closeAt ? `${formatDateTimeWeek(closeAt)} 마감` : null,
  ]
    .filter(Boolean)
    .join(", ");

  // 피그마 V1~V4: 본문 1200, 위 여백 24, 카드 사이 24
  return (
    <div className="min-h-dvh bg-canvas">
      <EditorHeader formId={form.id} active="results" title={form.title} status={form.status} saving={editor.saving} hasError={!!editor.error} responseCount={summary?.responseCount} viewer={viewer} />
      <main className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-5 sm:px-10 pt-6 pb-20">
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
              try {
                const url = await requestExport(form.id);
                const a = document.createElement("a");
                a.href = url;
                a.download = "";
                a.click();
              } catch (e) {
                toast(e instanceof Error ? e.message : "내보내지 못했어요");
              }
            }}
          >
            내보내기
          </Button>
        </div>

        {viewer ? (
          <>
            <div className="flex flex-col gap-1 rounded-xl bg-neutral-bg px-5 py-4">
              <p className="text-body-small font-semibold">조회자로 참여 중인 폼이에요</p>
              <p className="text-body-small text-text-secondary">응답 원문과 미제출 명단은 볼 수 없어요.</p>
            </div>
            <SummaryTab editor={editor} formId={form.id} onShowSubmissions={() => {}} viewer />
          </>
        ) : (
        <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-6">
          <PillTabsList>
            <PillTabsTrigger value="summary">요약</PillTabsTrigger>
            <PillTabsTrigger value="responses" count={summary?.responseCount}>
              {form.kind === "APPLICATION" ? "신청 명단" : "개별 응답"}
            </PillTabsTrigger>
            <PillTabsTrigger value="applications" count={pending || undefined}>
              신청 검토
            </PillTabsTrigger>
            <PillTabsTrigger value="submissions" count={submissions?.notSubmittedCount}>
              제출 현황
            </PillTabsTrigger>
          </PillTabsList>
          <TabsContent value="summary">
            <SummaryTab editor={editor} formId={form.id} onShowSubmissions={() => setTab("submissions")} />
          </TabsContent>
          <TabsContent value="responses">
            <ResponsesTab editor={editor} formId={form.id} application={form.kind === "APPLICATION"} counts={summary?.applicationCounts} />
          </TabsContent>
          <TabsContent value="applications">
            <ApplicationsTab formId={form.id} />
          </TabsContent>
          <TabsContent value="submissions">
            <SubmissionsTab formId={form.id} />
          </TabsContent>
        </Tabs>
        )}
      </main>
    </div>
  );
}
