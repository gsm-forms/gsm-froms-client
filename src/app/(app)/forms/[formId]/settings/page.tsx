"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useConfirm } from "@/components/confirm-provider";
import { ShareBox } from "@/components/share-box";
import { HistorySection } from "@/components/settings/history-section";
import { ManageSection } from "@/components/settings/manage-section";
import { ConflictDialog } from "@/components/editor/conflict-dialog";
import { EditorHeader } from "@/components/editor/editor-header";
import { AudiencePicker } from "@/components/settings/audience-picker";
import { Notice, RadioCard, SettingsSection } from "@/components/settings/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ApiError } from "@/lib/api";
import { useFormEditor, type FormEditor, type StatusAction } from "@/lib/editor";
import { FORM_STATUS_LABEL } from "@/lib/form-status";
import type { Anonymity, Audience, FormDetail, ResultVisibility, Visibility } from "@/lib/form-types";
import { formatDateTime, fromLocalInput, toLocalInput } from "@/lib/format";
import { isAudienceComplete } from "@/lib/publishing";

const ANONYMITY: { value: Anonymity; label: string; description: string }[] = [
  { value: "NAMED", label: "실명", description: "제작자가 누가 응답했는지 볼 수 있어요" },
  { value: "CREATOR_ANONYMOUS", label: "제작자 익명", description: "제작자에게는 응답자가 보이지 않아요" },
  { value: "UNLINKED", label: "비연결 익명", description: "응답과 응답자를 연결하지 않아요" },
];
const RESULTS: { value: ResultVisibility; label: string; description: string }[] = [
  { value: "PRIVATE", label: "제작자만", description: "결과는 폼 관리자만 볼 수 있어요" },
  { value: "AFTER_CLOSE", label: "마감 후 공개", description: "마감되면 응답자에게도 결과가 보여요" },
  { value: "PUBLIC", label: "바로 공개", description: "응답하면 바로 결과를 볼 수 있어요" },
];
const VISIBILITY: { value: Visibility; label: string; description: string }[] = [
  { value: "LINK", label: "링크로만", description: "링크나 QR을 아는 사람만 들어올 수 있어요" },
  { value: "LISTED", label: "목록에 표시", description: "응답 대상 학생에게 목록으로도 보여요" },
];

const sameTime = (a: string | null, b: string | null) =>
  (a ? new Date(a).getTime() : null) === (b ? new Date(b).getTime() : null);

function SettingsView({ editor, form }: { editor: FormEditor; form: FormDetail }) {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const saved = form.settings;
  const canEdit = form.role === "OWNER" || form.role === "EDITOR";
  const isOwner = form.role === "OWNER";

  const [audience, setAudience] = useState<Audience>({ type: "ALL" });
  const [audienceDirty, setAudienceDirty] = useState(false);
  const [audienceTouched, setAudienceTouched] = useState(false);
  const [anonymity, setAnonymity] = useState(saved.anonymity);
  const [resultVisibility, setResultVisibility] = useState(saved.resultVisibility);
  const [visibility, setVisibility] = useState(saved.visibility);
  const [allowEdit, setAllowEdit] = useState(saved.allowEdit);
  const [editUntil, setEditUntil] = useState(toLocalInput(saved.editUntil));
  const [closeAt, setCloseAt] = useState(toLocalInput(saved.closeAt));
  const [publishMode, setPublishMode] = useState<"now" | "schedule">(form.status === "SCHEDULED" ? "schedule" : "now");
  const [publishAt, setPublishAt] = useState(toLocalInput(form.status === "SCHEDULED" ? saved.openAt : null));
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const lockedAnonymity = form.status !== "DRAFT";
  const savedAnonymityIndex = ANONYMITY.findIndex((a) => a.value === saved.anonymity);

  const settingsPatch = () => {
    const next = {
      visibility,
      anonymity,
      resultVisibility,
      allowEdit,
      closeAt: fromLocalInput(closeAt),
      editUntil: allowEdit ? fromLocalInput(editUntil) : null,
    };
    const patch: Record<string, unknown> = {};
    if (next.visibility !== saved.visibility) patch.visibility = next.visibility;
    if (next.anonymity !== saved.anonymity) patch.anonymity = next.anonymity;
    if (next.resultVisibility !== saved.resultVisibility) patch.resultVisibility = next.resultVisibility;
    if (next.allowEdit !== saved.allowEdit) patch.allowEdit = next.allowEdit;
    if (!sameTime(next.closeAt, saved.closeAt)) patch.closeAt = next.closeAt;
    if (!sameTime(next.editUntil, saved.editUntil)) patch.editUntil = next.editUntil;
    return patch;
  };

  /** 화면에서 먼저 확인할 수 있는 것만 확인한다. 나머지는 서버가 알려 준다 */
  const validate = (action?: StatusAction): string | null => {
    const scheduling = action === "SCHEDULE";
    const now = Date.now();
    const open = scheduling ? fromLocalInput(publishAt) : null;
    if (scheduling && !open) return "게시할 시각을 정해 주세요";
    if (open && new Date(open).getTime() <= now) return "예약 시각은 지금보다 뒤여야 해요";
    const close = fromLocalInput(closeAt);
    // 건드리지 않은 저장값은 이미 지났어도 막지 않는다 (마감된 폼을 보관하는 경우 등)
    const closeChanged = !sameTime(close, saved.closeAt);
    const opening = action === "PUBLISH" || action === "SCHEDULE" || action === "RESUME";
    if (close && (closeChanged || opening) && new Date(close).getTime() <= now) return "마감 시각은 지금보다 뒤여야 해요";
    if (close && open && new Date(close) <= new Date(open)) return "마감 시각은 시작 시각보다 뒤여야 해요";
    const until = allowEdit ? fromLocalInput(editUntil) : null;
    if (until && close && new Date(until) > new Date(close)) return "수정 기한은 마감 시각을 넘을 수 없어요";
    if (!isAudienceComplete(audience)) return "응답 대상을 한 개 이상 골라 주세요";
    return null;
  };

  /** 설정과 응답 대상을 저장하고, action이 있으면 이어서 상태를 바꾼다 */
  const run = async (action?: StatusAction, label = "저장했어요") => {
    setNotice(null);
    const scheduling = action === "SCHEDULE";
    const message = validate(action);
    if (message) return setProblem(message);
    setProblem(null);

    const patch = settingsPatch();
    if (Object.keys(patch).length && !(await editor.updateSettings(patch))) return;
    if (audienceDirty) {
      if (!(await editor.setAudience(audience))) return;
      setAudienceDirty(false);
    }
    if (action) {
      const body = scheduling ? { action, publishAt: fromLocalInput(publishAt)! } : { action };
      if (!(await editor.changeStatus(body))) return;
      await queryClient.invalidateQueries({ queryKey: ["share", form.id] });
    }
    setNotice(label);
  };

  const confirmThen = async (title: string, description: string, confirmLabel: string, action: StatusAction, label: string, danger = false) => {
    if (await confirm({ title, description, confirmLabel, danger })) run(action, label);
  };

  const status = form.status;
  const sharing = status === "SCHEDULED" || status === "PUBLISHED" || status === "PAUSED";
  const busy = editor.saving;
  const [tab, setTab] = useState<"status" | "response" | "history" | "manage">("status");
  const tabs = [
    { key: "status" as const, label: "게시 상태" },
    { key: "response" as const, label: "응답 설정" },
    ...(canEdit ? [{ key: "history" as const, label: "게시 기록" }] : []),
    ...(isOwner ? [{ key: "manage" as const, label: "폼 관리" }] : []),
  ];

  return (
    <main className="mx-auto w-full max-w-[960px] space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-h1">게시 설정</h1>
        <span className="rounded-sm bg-disabled px-2 py-1 text-caption text-text-secondary">{FORM_STATUS_LABEL[status]}</span>
      </div>

      {problem && <Notice tone="error">{problem}</Notice>}
      {notice && !problem && <Notice tone="success">{notice}</Notice>}

      <div className="flex flex-col gap-8 md:flex-row">
        <nav aria-label="설정 메뉴" className="flex shrink-0 gap-1 md:w-[180px] md:flex-col">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-current={tab === t.key ? "page" : undefined}
              onClick={() => setTab(t.key)}
              className={cn("rounded-md px-3 py-2 text-left text-body-small", tab === t.key ? "bg-tint font-semibold text-brand" : "text-text-secondary hover:bg-disabled")}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col gap-6">
      {sharing && (
        <SettingsSection hidden={tab !== "status"} title="공유" description={status === "SCHEDULED" && saved.openAt ? `${formatDateTime(saved.openAt)}에 열려요` : undefined}>
          <ShareBox formId={form.id} />
        </SettingsSection>
      )}

      <fieldset disabled={!canEdit} className="flex min-w-0 flex-col gap-6">
        <SettingsSection hidden={tab !== "response"} title="응답 대상" description="누가 이 폼에 응답할 수 있는지 정해요">
          <AudiencePicker
            formId={form.id}
            value={audience}
            touched={audienceTouched}
            onChange={(next) => {
              setAudience(next);
              setAudienceDirty(true);
              setAudienceTouched(true);
            }}
          />
        </SettingsSection>

        <SettingsSection
          hidden={tab !== "response"}
          title="익명 수준"
          description={lockedAnonymity ? "게시한 뒤에는 익명성을 낮출 수 없어요" : "게시한 뒤에는 낮출 수 없으니 신중히 골라 주세요"}
        >
          {ANONYMITY.map((o, i) => (
            <RadioCard
              key={o.value}
              name="anonymity"
              label={o.label}
              description={o.description}
              checked={anonymity === o.value}
              disabled={lockedAnonymity && i < savedAnonymityIndex}
              onSelect={() => setAnonymity(o.value)}
            />
          ))}
        </SettingsSection>

        <SettingsSection hidden={tab !== "status"} title="게시 일정">
          {(status === "DRAFT" || status === "SCHEDULED") && (
            <>
              <RadioCard name="when" label="바로 게시" description="게시하면 바로 응답을 받아요" checked={publishMode === "now"} onSelect={() => setPublishMode("now")} />
              <RadioCard name="when" label="예약 게시" description="정한 시각에 자동으로 열려요" checked={publishMode === "schedule"} onSelect={() => setPublishMode("schedule")}>
                <Input type="datetime-local" aria-label="게시 시각" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />
              </RadioCard>
            </>
          )}
          <div className="rounded-lg border border-border p-4">
            <label className="block text-body-small font-semibold" htmlFor="close-at">
              마감 시각
            </label>
            <p className="mb-3 text-caption text-text-secondary">비워 두면 직접 마감할 때까지 응답을 받아요</p>
            <div className="flex gap-2">
              <Input id="close-at" type="datetime-local" value={closeAt} onChange={(e) => setCloseAt(e.target.value)} />
              {closeAt && (
                <Button type="button" variant="ghost" onClick={() => setCloseAt("")}>
                  지우기
                </Button>
              )}
            </div>
          </div>
        </SettingsSection>

        <SettingsSection hidden={tab !== "response"} title="응답 수정">
          <label className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
            <span>
              <span className="block text-body-small font-semibold">제출한 뒤에도 수정 허용</span>
              <span className="block text-caption text-text-secondary">응답자가 자기 응답을 고칠 수 있어요</span>
            </span>
            <Switch checked={allowEdit} onCheckedChange={setAllowEdit} />
          </label>
          {allowEdit && (
            <div className="rounded-lg border border-border p-4">
              <label className="block text-body-small font-semibold" htmlFor="edit-until">
                수정 기한
              </label>
              <p className="mb-3 text-caption text-text-secondary">비워 두면 마감 때까지 고칠 수 있어요</p>
              <Input id="edit-until" type="datetime-local" value={editUntil} onChange={(e) => setEditUntil(e.target.value)} />
            </div>
          )}
        </SettingsSection>

        <SettingsSection hidden={tab !== "response"} title="결과 공개">
          {RESULTS.map((o) => (
            <RadioCard key={o.value} name="result" label={o.label} description={o.description} checked={resultVisibility === o.value} onSelect={() => setResultVisibility(o.value)} />
          ))}
        </SettingsSection>

        <SettingsSection hidden={tab !== "response"} title="공개 범위">
          {VISIBILITY.map((o) => (
            <RadioCard key={o.value} name="visibility" label={o.label} description={o.description} checked={visibility === o.value} onSelect={() => setVisibility(o.value)} />
          ))}
        </SettingsSection>
      </fieldset>

      {canEdit && (
        <div hidden={tab !== "history"}>
          <HistorySection formId={form.id} responding={status === "PUBLISHED"} />
        </div>
      )}
      {isOwner && (
        <div hidden={tab !== "manage"}>
          <ManageSection formId={form.id} title={form.title} />
        </div>
      )}
        </div>
      </div>

      <div className="sticky bottom-0 -mx-6 flex flex-wrap items-center justify-end gap-3 border-t border-border bg-surface/95 px-6 py-4 backdrop-blur">
        {!canEdit && <span className="mr-auto text-body-small text-muted">이 폼의 설정은 볼 수만 있어요</span>}
        {canEdit && status !== "ARCHIVED" && (
          <Button variant="secondary" disabled={busy} onClick={() => run()}>
            설정 저장
          </Button>
        )}
        {isOwner && status === "DRAFT" && (
          <Button disabled={busy} onClick={() => run(publishMode === "schedule" ? "SCHEDULE" : "PUBLISH", publishMode === "schedule" ? "게시를 예약했어요" : "게시했어요")}>
            {publishMode === "schedule" ? "예약 게시" : "게시하기"}
          </Button>
        )}
        {isOwner && status === "SCHEDULED" && (
          <>
            <Button variant="secondary" disabled={busy} onClick={() => run("PUBLISH", "게시했어요")}>
              지금 게시
            </Button>
            <Button disabled={busy || publishMode !== "schedule"} onClick={() => run("SCHEDULE", "예약을 바꿨어요")}>
              예약 변경
            </Button>
          </>
        )}
        {isOwner && (status === "SCHEDULED" || status === "PUBLISHED") && (
          <Button variant="secondary" disabled={busy} onClick={() => run("PAUSE", "일시정지했어요")}>
            일시정지
          </Button>
        )}
        {isOwner && status === "PAUSED" && (
          <Button disabled={busy} onClick={() => run("RESUME", "다시 시작했어요")}>
            재개
          </Button>
        )}
        {isOwner && (status === "SCHEDULED" || status === "PUBLISHED" || status === "PAUSED") && (
          <Button variant="danger" disabled={busy} onClick={() => confirmThen("지금 마감할까요?", "마감하면 더 이상 응답을 받지 않아요.", "마감", "CLOSE", "마감했어요", true)}>
            마감하기
          </Button>
        )}
        {isOwner && status === "CLOSED" && (
          <Button variant="secondary" disabled={busy} onClick={() => confirmThen("이 폼을 보관할까요?", "보관한 폼은 목록에서 따로 모아 봐요.", "보관", "ARCHIVE", "보관했어요")}>
            보관
          </Button>
        )}
      </div>
    </main>
  );
}

export default function SettingsPage() {
  const params = useParams<{ formId: string }>();
  const editor = useFormEditor(Number(params.formId));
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

  return (
    <div className="min-h-dvh bg-canvas pb-12">
      <EditorHeader formId={form.id} active="settings" title={form.title} status={form.status} saving={editor.saving} hasError={!!editor.error} />
      <ConflictDialog editor={editor} />
      {editor.error && (
        <div role="status" className="bg-error-bg px-6 py-3 text-center text-body-small text-error">
          {editor.error}
        </div>
      )}
      <div className="mx-auto mt-8 max-w-[1200px] px-6">
        <SettingsView editor={editor} form={form} />
      </div>
    </div>
  );
}
