"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { EditorHeader } from "@/components/editor/editor-header";
import { ResponsesTab } from "@/components/results/responses-tab";
import { SubmissionsTab } from "@/components/results/submissions-tab";
import { SummaryTab } from "@/components/results/summary-tab";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiError } from "@/lib/api";
import { useFormEditor } from "@/lib/editor";
import { formatDate } from "@/lib/format";
import { exportUrl } from "@/lib/results";

export default function ResultsPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const editor = useFormEditor(formId);
  const { form } = editor;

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
  return (
    <div className="min-h-dvh bg-canvas pb-16">
      <EditorHeader formId={form.id} active="results" title={form.title} status={form.status} saving={editor.saving} hasError={!!editor.error} />
      <main className="mx-auto mt-8 w-full max-w-[1080px] px-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-h1 font-bold">{form.title}</h1>
            {closeAt && <p className="mt-1 text-body-small text-text-secondary">{formatDate(closeAt)} 마감</p>}
          </div>
          <Button asChild variant="secondary" size="sm">
            <a href={exportUrl(form.id)} download>
              <Download className="size-4" />
              내보내기
            </a>
          </Button>
        </div>

        <Tabs defaultValue="submissions" className="mt-6">
          <TabsList>
            <TabsTrigger value="summary">요약</TabsTrigger>
            <TabsTrigger value="responses">개별 응답</TabsTrigger>
            <TabsTrigger value="submissions">제출 현황</TabsTrigger>
          </TabsList>
          <div className="mt-6">
            <TabsContent value="summary">
              <SummaryTab editor={editor} formId={form.id} />
            </TabsContent>
            <TabsContent value="responses">
              <ResponsesTab editor={editor} formId={form.id} />
            </TabsContent>
            <TabsContent value="submissions">
              <SubmissionsTab formId={form.id} />
            </TabsContent>
          </div>
        </Tabs>
      </main>
    </div>
  );
}
