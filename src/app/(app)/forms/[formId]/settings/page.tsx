"use client";

import { FormLoadError } from "@/components/form-load-error";
import { useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useConfirm } from "@/components/confirm-provider";
import { CollaboratorSection } from "@/components/settings/collaborator-section";
import { HistorySection } from "@/components/settings/history-section";
import { ManageSection } from "@/components/settings/manage-section";
import { ConflictDialog } from "@/components/editor/conflict-dialog";
import { EditorHeader } from "@/components/editor/editor-header";
import { AudiencePicker } from "@/components/settings/audience-picker";
import { toast } from "@/components/ui/toast";
import { RadioCard, SettingsGroup, SettingsRow, SettingsSection, StatusDot, ToggleRow } from "@/components/settings/fields";
import { Button } from "@/components/ui/button";
import { DateTimeField } from "@/components/ui/date-time-field";
import { useFormEditor, type FormEditor, type StatusAction } from "@/lib/editor";
import { FORM_STATUS_LABEL } from "@/lib/form-status";
import type { Anonymity, Audience, FormDetail, ResultVisibility, Visibility } from "@/lib/form-types";
import { formatDateTime, formatDue, fromLocalInput, toLocalInput } from "@/lib/format";
import { fetchAudiencePreview, isAudienceComplete, savedAudienceKey, useSavedAudience } from "@/lib/publishing";
import { useResponseCount, useSubmissions } from "@/lib/results";

/** 응답 대상 요약 (예: "1·2학년", "2학년 3반 외 2개 반") */
function describeAudience(a: Audience): string {
  switch (a.type) {
    case "ALL":
      return "전교생";
    case "GRADE":
      return a.grades.length ? `${[...a.grades].sort().join("·")}학년` : "학년을 골라 주세요";
    case "CLASS": {
      const [head, ...rest] = a.classes;
      if (!head) return "반을 골라 주세요";
      return `${head.grade}학년 ${head.classNum}반${rest.length ? ` 외 ${rest.length}개 반` : ""}`;
    }
    case "CUSTOM":
      return a.studentIds.length ? `지정 학생 ${a.studentIds.length}명` : "학생을 골라 주세요";
  }
}

const ANONYMITY: { value: Anonymity; label: string; description: string }[] = [
  { value: "NAMED", label: "실명 (기본)", description: "이름과 학번이 함께 보여요." },
  { value: "CREATOR_ANONYMOUS", label: "제작자 익명", description: "이름은 숨기고, 중복 제출만 막아요." },
  { value: "UNLINKED", label: "비연결 익명", description: "계정과 연결하지 않아서 수정, 취소, 미제출 알림을 쓸 수 없어요." },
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

/** 저장하지 않은 변경이 있으면 새로고침·닫기·다른 화면 이동 전에 확인한다 */
function useLeaveGuard(dirty: boolean) {
  const router = useRouter();
  const confirm = useConfirm();

  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    // 앱 안의 링크는 새로고침이 아니라서 따로 막는다
    const onClick = async (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank") return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const to = new URL(link.href);
      if (to.origin !== location.origin || to.pathname === location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      const leave = await confirm({
        title: "저장하지 않고 나갈까요?",
        description: "바꾼 설정이 저장되지 않았어요.",
        confirmLabel: "나가기",
        danger: true,
      });
      if (leave) router.push(`${to.pathname}${to.search}${to.hash}`);
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, router, confirm]);
}

function SettingsView({ editor, form, onDirtyChange }: { editor: FormEditor; form: FormDetail; onDirtyChange: (dirty: boolean) => void }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const confirm = useConfirm();
  const saved = form.settings;
  const canEdit = form.role === "OWNER" || form.role === "EDITOR";
  const isOwner = form.role === "OWNER";

  const savedAudience = useSavedAudience(form.id, canEdit);
  // 고치기 전에는 서버에 저장된 값을 그대로 보여 준다
  const [editedAudience, setEditedAudience] = useState<Audience | null>(null);
  const audience = editedAudience ?? savedAudience.data?.audience ?? null;
  const audienceDirty = editedAudience !== null;
  const [anonymity, setAnonymity] = useState(saved.anonymity);
  const [resultVisibility, setResultVisibility] = useState(saved.resultVisibility);
  const [visibility, setVisibility] = useState(saved.visibility);
  const [allowEdit, setAllowEdit] = useState(saved.allowEdit);
  const [editUntil, setEditUntil] = useState(toLocalInput(saved.editUntil));
  const [closeAt, setCloseAt] = useState(toLocalInput(saved.closeAt));
  const [editingAudience, setEditingAudience] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState(false);
  const [editingUntil, setEditingUntil] = useState(false);
  // 지금 대상 인원은 제출 현황에서 가져온다
  const targetCount = useSubmissions(form.id).data?.targetCount;
  // 시작 시각은 열리기 전(초안·예약)에만 고친다
  const startEditable = form.status === "DRAFT" || form.status === "SCHEDULED";
  const [publishAt, setPublishAt] = useState(toLocalInput(startEditable ? saved.openAt : null));
  // 입력칸은 분 단위라, 초가 붙은 저장값은 입력칸 값끼리 견줘야 바꾼 것으로 잘못 보지 않는다
  const startChanged = startEditable && publishAt !== toLocalInput(saved.openAt);
  // 피그마 P1: 시작 칸을 비워 두면 바로 게시, 시각을 고르면 예약 게시
  const publishMode = publishAt ? "schedule" : "now";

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
    const patch: Partial<FormDetail["settings"]> = {};
    if (startChanged) patch.openAt = fromLocalInput(publishAt);
    if (next.visibility !== saved.visibility) patch.visibility = next.visibility;
    if (next.anonymity !== saved.anonymity) patch.anonymity = next.anonymity;
    if (next.resultVisibility !== saved.resultVisibility) patch.resultVisibility = next.resultVisibility;
    if (next.allowEdit !== saved.allowEdit) patch.allowEdit = next.allowEdit;
    if (!sameTime(next.closeAt, saved.closeAt)) patch.closeAt = next.closeAt;
    if (!sameTime(next.editUntil, saved.editUntil)) patch.editUntil = next.editUntil;
    return patch;
  };

  // 게시한 뒤에는 편집자가 시작·마감을 미루기만 할 수 있다 (서버 규칙)
  const laterOnly = !isOwner && form.status !== "DRAFT";
  const isEarlier = (next: string | null, before: string | null) => !!next && (!before || new Date(next) < new Date(before));

  /** 화면에서 먼저 확인할 수 있는 것만 확인한다. 나머지는 서버가 알려 준다 */
  const validate = (action?: StatusAction): string | null => {
    const scheduling = action === "SCHEDULE";
    const now = Date.now();
    const open = scheduling ? fromLocalInput(publishAt) : null;
    if (scheduling && !open) return "게시할 시각을 정해 주세요";
    if (open && new Date(open).getTime() <= now) return "예약 시각은 지금보다 뒤여야 해요";
    const start = startChanged ? fromLocalInput(publishAt) : null;
    if (start && new Date(start).getTime() <= now) return "시작 시각은 지금보다 뒤여야 해요";
    const close = fromLocalInput(closeAt);
    if (close && start && new Date(close) <= new Date(start)) return "마감 시각은 시작 시각보다 뒤여야 해요";
    // 건드리지 않은 저장값은 이미 지났어도 막지 않는다 (마감된 폼을 보관하는 경우 등)
    const closeChanged = !sameTime(close, saved.closeAt);
    if (laterOnly && closeChanged && isEarlier(close, saved.closeAt)) return "마감은 미룰 수만 있어요. 앞당기려면 소유자에게 요청해 주세요.";
    if (laterOnly && start && isEarlier(start, saved.openAt)) return "시작은 미룰 수만 있어요. 앞당기려면 소유자에게 요청해 주세요.";
    const opening = action === "PUBLISH" || action === "SCHEDULE" || action === "RESUME";
    if (close && (closeChanged || opening) && new Date(close).getTime() <= now) return "마감 시각은 지금보다 뒤여야 해요";
    if (close && open && new Date(close) <= new Date(open)) return "마감 시각은 시작 시각보다 뒤여야 해요";
    const until = allowEdit ? fromLocalInput(editUntil) : null;
    if (until && close && new Date(until) > new Date(close)) return "수정 기한은 마감 시각을 넘을 수 없어요";
    if (editedAudience && !isAudienceComplete(editedAudience)) return "응답 대상을 한 개 이상 골라 주세요";
    return null;
  };

  /** 설정과 응답 대상을 저장하고, action이 있으면 이어서 상태를 바꾼다 */
  const run = async (action?: StatusAction, label = "저장했어요") => {
    const scheduling = action === "SCHEDULE";
    const message = validate(action);
    if (message) {
      toast(message);
      return;
    }

    const patch = settingsPatch();
    if (Object.keys(patch).length && !(await editor.updateSettings(patch))) return;
    if (editedAudience) {
      if (!(await editor.setAudience(editedAudience))) return;
      const names = savedAudience.data?.students ?? [];
      queryClient.setQueryData(savedAudienceKey(form.id), { audience: editedAudience, students: names });
      setEditedAudience(null);
      // 화면의 대상 인원을 새 대상 기준으로 다시 센다. 지정 학생의 이름도 다시 받는다
      void queryClient.invalidateQueries({ queryKey: savedAudienceKey(form.id) });
      void queryClient.invalidateQueries({ queryKey: ["audience-preview", form.id] });
      void queryClient.invalidateQueries({ queryKey: ["results", form.id, "submissions"] });
    }
    if (action) {
      const body = scheduling ? { action, publishAt: fromLocalInput(publishAt)! } : { action };
      if (!(await editor.changeStatus(body))) return;
      await queryClient.invalidateQueries({ queryKey: ["share", form.id] });
      // 게시(예약 포함)하면 피그마 P3 게시 완료 화면으로 보낸다
      if (action === "PUBLISH" || action === "SCHEDULE") {
        router.push(`/forms/${form.id}/published`);
        return;
      }
    }
    toast(label);
  };

  const confirmThen = async (title: string, description: string, confirmLabel: string, action: StatusAction, label: string, danger = false) => {
    if (await confirm({ title, description, confirmLabel, danger })) run(action, label);
  };

  const status = form.status;
  const busy = editor.saving;
  const draft = status === "DRAFT";
  const dirty = Object.keys(settingsPatch()).length > 0 || audienceDirty;
  useLeaveGuard(dirty);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  const anonymityLabel = ANONYMITY.find((a) => a.value === anonymity)!.label;
  const closeText = fromLocalInput(closeAt) ? `${formatDue(fromLocalInput(closeAt)!)} 마감` : "마감 없음";

  /* 응답 대상, 익명 수준, 일정, 응답 설정: 초안과 게시 후 화면이 같이 쓴다 */
  // 조회자는 저장된 대상을 읽을 권한이 없다
  const audienceField = !canEdit ? (
    <p className="text-body-small">{targetCount !== undefined ? `${targetCount}명` : "응답 대상은 편집자만 볼 수 있어요"}</p>
  ) : (
    <AudiencePicker
      formId={form.id}
      value={audience}
      students={savedAudience.data?.students}
      loadError={savedAudience.error}
      onChange={setEditedAudience}
    />
  );
  const anonymityField = ANONYMITY.map((o, i) => (
    <RadioCard
      key={o.value}
      name="anonymity"
      label={o.label}
      description={o.description}
      checked={anonymity === o.value}
      disabled={lockedAnonymity && i < savedAnonymityIndex}
      onSelect={() => setAnonymity(o.value)}
    />
  ));
  const closeField = (
    <div className="flex flex-1 flex-col gap-2">
      <label className="text-label" htmlFor="close-at">
        마감
      </label>
      <DateTimeField id="close-at" placeholder="마감 없음" value={closeAt} onChange={setCloseAt} rangeFrom={publishAt} rangeTo={closeAt} />
      {laterOnly && <p className="text-caption text-text-secondary">마감은 미룰 수만 있어요. 앞당기려면 소유자에게 요청해 주세요.</p>}
    </div>
  );
  const startField = (
    <div className="flex flex-1 flex-col gap-2">
      <label className="text-label" htmlFor="publish-at">
        시작
      </label>
      <DateTimeField id="publish-at" placeholder="바로 게시" defaultTime="09:00" value={publishAt} onChange={setPublishAt} rangeFrom={publishAt} rangeTo={closeAt} />
    </div>
  );
  const afterSubmitField = (
    <>
      <ToggleRow label="제출 후 수정 허용" helper="응답자가 자기 응답을 고칠 수 있어요." checked={allowEdit} onCheckedChange={setAllowEdit} />
      {allowEdit && !editUntil && !editingUntil && (
        <div className="pl-[52px]">
          <Button type="button" variant="ghost" size="sm" className="-ml-4" onClick={() => setEditingUntil(true)}>
            수정 기한 정하기
          </Button>
        </div>
      )}
      {allowEdit && (editUntil || editingUntil) && (
        <div className="flex flex-col gap-2 pl-[52px]">
          <label className="text-label" htmlFor="edit-until">
            수정 기한
          </label>
          <DateTimeField id="edit-until" placeholder="마감 때까지" value={editUntil} onChange={setEditUntil} />
          <p className="text-body-small text-text-secondary">비워 두면 마감 때까지 고칠 수 있어요.</p>
        </div>
      )}
    </>
  );
  const resultField = RESULTS.map((o) => (
    <RadioCard key={o.value} name="result" label={o.label} description={o.description} checked={resultVisibility === o.value} onSelect={() => setResultVisibility(o.value)} />
  ));
  const visibilityField = VISIBILITY.map((o) => (
    <RadioCard key={o.value} name="visibility" label={o.label} description={o.description} checked={visibility === o.value} onSelect={() => setVisibility(o.value)} />
  ));

  if (draft) {
    // 피그마 P1 게시 설정: 640 너비 카드 한 장에 묶음을 선으로 나누고, 아래에 게시 바를 붙인다
    return (
      <>
        <main className="mx-auto flex w-full max-w-[640px] flex-col gap-6 pb-32">
          <h1 className="text-h1">게시 설정</h1>
          <fieldset disabled={!canEdit} className="flex min-w-0 flex-col gap-8 rounded-2xl border border-border bg-surface px-5 sm:px-10 py-8">
            <DraftGroup title="응답 대상">{audienceField}</DraftGroup>
            <DraftGroup title="익명 수준" description="게시한 뒤에는 익명성을 낮출 수 없어요.">
              <div>{anonymityField}</div>
            </DraftGroup>
            <DraftGroup title="게시 일정">
              <div className="flex flex-col gap-4 sm:flex-row">
                {startField}
                {closeField}
              </div>
            </DraftGroup>
            <DraftGroup title="응답 설정">
              {afterSubmitField}
              <div>
                <p className="mb-1 text-label">결과 공개</p>
                {resultField}
              </div>
              <div>
                <p className="mb-1 text-label">공개 범위</p>
                {visibilityField}
              </div>
            </DraftGroup>
          </fieldset>
        </main>
        <PublishBar warning={dirty} summary={dirty ? "저장하지 않은 변경이 있어요." : `${anonymityLabel}으로 응답해요. ${closeText}`}>
          {canEdit && (
            <Button variant="secondary" disabled={busy} onClick={() => run()}>
              임시 저장
            </Button>
          )}
          {isOwner && (
            <Button
              disabled={busy}
              onClick={async () => {
                // 피그마 O1: 게시 전에 한 번 더 확인한다. 첫 응답이 오면 익명 수준을 못 바꾼다
                const scheduling = publishMode === "schedule";
                const close = fromLocalInput(closeAt);
                const who = editedAudience ? describeAudience(editedAudience) : targetCount !== undefined ? `${targetCount}명` : "응답 대상";
                const ok = await confirm({
                  title: scheduling ? "이대로 예약할까요?" : "이대로 게시할까요?",
                  description: `${who}이 ${close ? `${formatDue(close)}까지 응답해요.` : "마감 없이 응답을 받아요."}\n첫 응답 후에는 익명 수준을 바꿀 수 없어요.`,
                  confirmLabel: scheduling ? "예약하기" : "게시하기",
                });
                if (ok) run(scheduling ? "SCHEDULE" : "PUBLISH", scheduling ? "게시를 예약했어요" : "게시했어요");
              }}
            >
              {publishMode === "schedule" ? "예약 게시" : "게시하기"}
            </Button>
          )}
        </PublishBar>
      </>
    );
  }

  // 피그마 S1 설정: 왼쪽 메뉴 200 · 가운데 카드 640 · 오른쪽 균형 칸 200
  const sections = [
    { id: "status", label: "게시 상태" },
    { id: "response", label: "응답 설정" },
    ...(isOwner ? [{ id: "collaborators", label: "공동작업자" }] : []),
    ...(canEdit ? [{ id: "history", label: "게시 기록" }] : []),
    ...(isOwner ? [{ id: "manage", label: "폼 관리" }] : []),
  ];
  // 피그마 S1: "12월 4일 (금) 18:00 ~ 12월 11일 (금) 18:00"
  const periodStart = status === "SCHEDULED" ? fromLocalInput(publishAt) : saved.openAt;
  const periodEnd = fromLocalInput(closeAt);
  const periodText = `${periodStart ? formatDue(periodStart) : "게시할 때"} ~ ${periodEnd ? formatDue(periodEnd) : "마감 없음"}`;
  const statusDescription =
    status === "PAUSED" && form.pausedAt && form.pausedBy
      ? `${formatDateTime(form.pausedAt)}에 ${form.pausedBy.name}님이 멈췄어요.`
      : status === "SCHEDULED" && saved.openAt
      ? `${formatDue(saved.openAt)}에 열려요.`
      : saved.closeAt && (status === "PUBLISHED" || status === "PAUSED")
        ? `${formatDue(saved.closeAt)}에 마감돼요.`
        : status === "CLOSED"
          ? "응답을 더 받지 않아요."
          : undefined;

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1200px] items-start justify-between gap-8">
        <SectionNav sections={sections} />
        <main className="flex w-full max-w-[640px] min-w-0 flex-col gap-4 pb-32">
          <h1 className="text-h1">설정</h1>

          <SettingsSection
            id="status"
            title="게시 상태"
            badge={<StatusDot label={FORM_STATUS_LABEL[status]} />}
            description={statusDescription}
          >
            <div className="-mb-4">
              <fieldset disabled={!canEdit} className="min-w-0">
                <SettingsRow
                  label="응답 대상"
                  description={editedAudience ? describeAudience(editedAudience) : targetCount !== undefined ? `${targetCount}명` : "지금 대상을 그대로 유지해요"}
                >
                  <Button variant="secondary" size="sm" aria-expanded={editingAudience} onClick={() => setEditingAudience((v) => !v)}>
                    {editingAudience ? "접기" : "대상 바꾸기"}
                  </Button>
                </SettingsRow>
                {editingAudience && <div className="pb-4">{audienceField}</div>}
              </fieldset>
              {isOwner && status !== "ARCHIVED" && (
                <SettingsRow label="상태 바꾸기">
                  {status === "SCHEDULED" && (
                    <Button variant="secondary" size="sm" disabled={busy} onClick={() => run("PUBLISH", "게시했어요")}>
                      지금 게시
                    </Button>
                  )}
                  {(status === "SCHEDULED" || status === "PUBLISHED") && (
                    <Button variant="secondary" size="sm" disabled={busy} onClick={() => confirmThen("응답을 잠시 멈출까요?", "새 응답과 답변 수정을 받지 않아요. 이미 받은 응답은 그대로예요.", "일시정지", "PAUSE", "일시정지했어요")}>
                      일시정지
                    </Button>
                  )}
                  {status === "PAUSED" && (
                    <Button size="sm" disabled={busy} onClick={() => confirmThen("다시 열까요?", "고친 내용이 있으면 새 버전으로 게시돼요.\n이미 받은 응답은 그대로예요.", "다시 열기", "RESUME", "다시 열었어요")}>
                      다시 열기
                    </Button>
                  )}
                  {(status === "SCHEDULED" || status === "PUBLISHED" || status === "PAUSED") && (
                    <Button variant="secondary" size="sm" disabled={busy} onClick={() => confirmThen("지금 마감할까요?", "마감하면 더 이상 응답을 받지 않아요.", "마감", "CLOSE", "마감했어요", true)}>
                      지금 마감
                    </Button>
                  )}
                  {status === "CLOSED" && (
                    <Button variant="secondary" size="sm" disabled={busy} onClick={() => confirmThen("이 폼을 보관할까요?", "응답과 결과는 그대로 남아요.", "보관", "ARCHIVE", "보관했어요")}>
                      보관
                    </Button>
                  )}
                </SettingsRow>
              )}
            </div>
          </SettingsSection>

          <fieldset disabled={!canEdit} className="min-w-0">
            <SettingsSection id="response" title="응답 설정">
              <SettingsGroup first title="응답 기간">
                <p className="text-body-small">{periodText}</p>
                {editingPeriod ? (
                  status === "SCHEDULED" ? (
                    <div className="flex flex-col gap-4 sm:flex-row">
                      {startField}
                      {closeField}
                    </div>
                  ) : (
                    closeField
                  )
                ) : (
                  <Button variant="secondary" size="sm" className="self-start" onClick={() => setEditingPeriod(true)}>
                    기간 변경
                  </Button>
                )}
              </SettingsGroup>
              <SettingsGroup title="익명 수준" description={lockedAnonymity ? "게시한 뒤에는 익명성을 낮출 수 없어요." : undefined}>
                <div>{anonymityField}</div>
              </SettingsGroup>
              <SettingsGroup title="제출 후">{afterSubmitField}</SettingsGroup>
              <SettingsGroup title="결과 공개">
                <div>{resultField}</div>
              </SettingsGroup>
              <SettingsGroup title="공개 범위">
                <div>{visibilityField}</div>
              </SettingsGroup>
            </SettingsSection>
          </fieldset>

          {isOwner && <CollaboratorSection id="collaborators" formId={form.id} />}
          {canEdit && <HistorySection id="history" formId={form.id} responding={status === "PUBLISHED"} />}
          {isOwner && <ManageSection id="manage" formId={form.id} title={form.title} />}
        </main>
        <div className="hidden w-[200px] shrink-0 xl:block" aria-hidden />
      </div>

      {(dirty || !canEdit) && (
        <PublishBar warning={canEdit} summary={canEdit ? "저장하지 않은 변경이 있어요." : "이 폼의 설정은 볼 수만 있어요."}>
          {canEdit && (
            <Button
              disabled={busy}
              onClick={async () => {
                // 피그마 O12: 응답 대상을 바꿔 저장하면 누가 빠지고 새로 들어오는지 먼저 알려 준다
                if (editedAudience && isAudienceComplete(editedAudience)) {
                  const p = await fetchAudiencePreview(form.id, editedAudience).catch(() => null);
                  if (p) {
                    const lines = [
                      `응답 대상이 ${p.before}명에서 ${p.after}명이 돼요.`,
                      p.removed > 0 ? `대상에서 빠지는 학생 ${p.removed}명` : null,
                      p.alreadySubmittedRemoved ? `이미 제출한 ${p.alreadySubmittedRemoved}명은 답변을 고칠 수 없게 돼요.` : null,
                      `새로 대상이 되는 학생 ${p.added}명`,
                    ].filter(Boolean);
                    const ok = await confirm({ title: "응답 대상을 바꿀까요?", description: lines.join("\n"), confirmLabel: "대상 바꾸기" });
                    if (!ok) return;
                  }
                }
                run();
              }}
            >
              설정 저장
            </Button>
          )}
        </PublishBar>
      )}
    </>
  );
}

function DraftGroup({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-border pt-8 first:border-t-0 first:pt-0">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3">{title}</h2>
        {description && <p className="text-body-small text-text-secondary">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** 피그마 Publish bar: 화면 아래 고정, 높이 80, 640 너비 안에 요약과 버튼 */
function PublishBar({ summary, warning, children }: { summary: string; warning?: boolean; children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex h-[calc(5rem+env(safe-area-inset-bottom))] justify-center border-t border-border bg-surface px-5 pb-[env(safe-area-inset-bottom)] sm:px-10">
      <div className="flex w-full max-w-[640px] items-center justify-between gap-4">
        {/* 좁은 화면에서는 요약을 숨기지만, 저장하지 않았다는 경고는 남긴다 */}
        <p className={cn("min-w-0 text-body-small", warning ? "font-medium text-warning max-sm:text-caption" : "truncate max-sm:hidden")}>{summary}</p>
        <div className="flex shrink-0 gap-2 max-sm:flex-1 max-sm:*:flex-1">{children}</div>
      </div>
    </div>
  );
}

/** 피그마 Section nav: 누르면 그 카드로 내려가고, 화면에 보이는 카드를 표시한다 */
function SectionNav({ sections }: { sections: { id: string; label: string }[] }) {
  const [current, setCurrent] = useState(sections[0]?.id);
  const ids = sections.map((s) => s.id).join(",");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setCurrent(top.target.id);
      },
      { rootMargin: "-96px 0px -60% 0px" },
    );
    ids.split(",").forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);

  return (
    <nav aria-label="설정 메뉴" className="sticky top-24 hidden w-[200px] shrink-0 flex-col gap-1 pt-14 lg:flex">
      {sections.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-current={current === s.id ? "location" : undefined}
          onClick={() => setCurrent(s.id)}
          className={cn(
            "flex h-10 items-center rounded-md px-3 text-[14px] leading-5 font-medium",
            current === s.id ? "bg-tint text-brand-pressed" : "text-text-secondary hover:bg-disabled",
          )}
        >
          {s.label}
        </a>
      ))}
    </nav>
  );
}

export default function SettingsPage() {
  const params = useParams<{ formId: string }>();
  const editor = useFormEditor(Number(params.formId));
  const [unsaved, setUnsaved] = useState(false);
  const { form } = editor;
  const { data: responseCount } = useResponseCount(Number(params.formId), !!form && form.status !== "DRAFT");

  if (editor.isPending) return <div className="min-h-dvh" aria-busy="true" />;
  if (!form) {
    return <FormLoadError error={editor.loadError} what="설정" />;
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <EditorHeader
        formId={form.id}
        active={form.status === "DRAFT" ? undefined : "settings"}
        backHref={form.status === "DRAFT" ? `/forms/${form.id}` : undefined}
        title={form.title}
        status={form.status}
        saving={editor.saving}
        hasError={!!editor.error}
        unsaved={unsaved}
        responseCount={form.status === "DRAFT" ? undefined : responseCount}
      />
      <ConflictDialog editor={editor} />
      <div className="px-5 sm:px-10 pt-8">
        <SettingsView editor={editor} form={form} onDirtyChange={setUnsaved} />
      </div>
    </div>
  );
}
