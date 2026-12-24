"use client";

import { useState } from "react";
import { QuestionPreview } from "@/components/question-preview";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/format";
import { errorMessage, useVersion, useVersions } from "@/lib/publishing";
import { diffVersions } from "@/lib/version-diff";
import { cn } from "@/lib/utils";
import { SettingsSection } from "./fields";

const KIND_LABEL = { added: "추가", changed: "수정", removed: "삭제" } as const;

function Changes({ formId, version }: { formId: number; version: number }) {
  const current = useVersion(formId, version);
  const previous = useVersion(formId, version > 1 ? version - 1 : null);
  if (version === 1) return <p className="text-body-small text-muted">첫 번째 버전이라 비교할 앞 버전이 없어요</p>;
  if (current.isPending || previous.isPending) return <p className="text-body-small text-muted">불러오는 중…</p>;
  if (!current.data || !previous.data) return <p className="text-body-small text-error">{errorMessage(current.error ?? previous.error)}</p>;
  const changes = diffVersions(previous.data, current.data);
  if (changes.length === 0) return <p className="text-body-small text-muted">질문은 바뀌지 않았어요</p>;
  return (
    <ul className="divide-y divide-border border-t border-border">
      {changes.map((c, i) => (
        <li key={i} className="flex gap-6 py-4">
          <span className={cn("w-8 shrink-0 text-caption font-medium", c.kind === "removed" ? "text-error" : "text-muted")}>{KIND_LABEL[c.kind]}</span>
          <div>
            <p className="text-body-small font-semibold">{c.title}</p>
            <p className="mt-1 text-body-small text-text-secondary">{c.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function VersionDialog({ formId, version, onClose }: { formId: number; version: number | null; onClose: () => void }) {
  const { data, error } = useVersion(formId, version);
  return (
    <Dialog open={version !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85dvh] max-w-[720px] overflow-y-auto">
        <DialogTitle>버전 {version} 질문</DialogTitle>
        <DialogDescription>{data ? `${formatDateTime(data.publishedAt)}에 게시한 내용이에요` : " "}</DialogDescription>
        {error && <p className="mt-4 text-body-small text-error">{errorMessage(error)}</p>}
        {data && (
          <div className="mt-6 space-y-8">
            {[...data.sections]
              .sort((a, b) => a.order - b.order)
              .map((s) => (
                <section key={s.id}>
                  <h3 className="text-body font-semibold">{s.title}</h3>
                  <div className="mt-3 divide-y divide-border">
                    {data.questions
                      .filter((q) => q.sectionId === s.id)
                      .sort((a, b) => a.order - b.order)
                      .map((q) => (
                        <div key={q.id} className="space-y-3 py-5">
                          <p className="text-body-small font-semibold">
                            {q.title}
                            {q.required && <span className="ml-1 text-error">*</span>}
                          </p>
                          <QuestionPreview question={q} />
                        </div>
                      ))}
                  </div>
                </section>
              ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** 게시한 버전 목록과, 고른 버전에서 앞 버전과 달라진 질문 */
export function HistorySection({ id, formId, responding }: { id?: string; formId: number; responding: boolean }) {
  const { data: versions, error, isPending } = useVersions(formId, true);
  const [picked, setPicked] = useState<number | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);

  const latest = versions?.[0]?.version ?? null;
  // 피그마 S1처럼 처음에는 목록만 보여 주고, 버전을 누르면 바뀐 내용을 펼친다
  const selected = picked;

  return (
    <>
      <SettingsSection id={id} title="게시 기록">
        {isPending && <p className="text-body-small text-muted">불러오는 중…</p>}
        {error && <p className="text-body-small text-error">{errorMessage(error)}</p>}
        {versions?.length === 0 && <p className="text-body-small text-muted">아직 게시한 적이 없어요</p>}
        {versions && versions.length > 0 && (
          <ul>
            {versions.map((v) => (
              <li key={v.version} className="flex items-center justify-between gap-4 border-t border-border py-4">
                <button
                  type="button"
                  aria-pressed={selected === v.version}
                  className="flex min-w-0 flex-1 flex-col gap-1 text-left"
                  onClick={() => setPicked(picked === v.version ? null : v.version)}
                >
                  <span className="flex items-baseline gap-2">
                    <span className={cn("text-label", selected === v.version && "text-brand-pressed")}>버전 {v.version}</span>
                    {v.version === latest && responding && <span className="text-caption text-text-secondary">지금 응답 받는 버전</span>}
                  </span>
                  <span className="truncate text-caption text-text-secondary">
                    {[`${formatDateTime(v.publishedAt)} 게시`, v.publishedBy?.name].filter(Boolean).join(", ")}
                  </span>
                </button>
                <span className="shrink-0 text-body-small text-text-secondary">응답 {v.responseCount}개</span>
                <Button type="button" size="sm" variant="secondary" onClick={() => setViewing(v.version)}>
                  질문 보기
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>
      {selected !== null && (
        <SettingsSection title={`버전 ${selected}에서 바뀐 내용`}>
          <Changes formId={formId} version={selected} />
        </SettingsSection>
      )}
      <VersionDialog formId={formId} version={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
