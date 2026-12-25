"use client";

import { ChevronDown, LayoutGrid, List, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { useConfirm } from "@/components/confirm-provider";
import { CreateFormDialog, useStartBlankForm } from "@/components/create-form-dialog";
import { EmptyState } from "@/components/empty-state";
import { FormCard } from "@/components/form-card";
import { SaveTemplateDialog } from "@/components/save-template-dialog";
import { useSendReminder } from "@/components/results/submissions-tab";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { JoinedForms } from "@/components/home/joined-forms";
import { useDuplicateForm } from "@/lib/copy-form";
import { FORM_STATUS_LABEL, type FormStatus } from "@/lib/form-status";
import { formatDate, formatDateTime, formatDue } from "@/lib/format";
import { FORM_ROLE_LABEL, useDeleteForm, useForms, type FormSummary } from "@/lib/forms";
import { useAnswerInvitation, useNotifications } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const formHref = (form: FormSummary) => `/forms/${form.id}`;

// 피그마 GSM/Status filter menu: 진행 중은 응답 받는 중과 일시정지를 묶는다
const STATUS_FILTERS = [
  { key: "ALL", label: "전체", match: () => true },
  { key: "ACTIVE", label: "진행 중", match: (s: FormStatus) => s === "PUBLISHED" || s === "PAUSED" },
  { key: "SCHEDULED", label: "게시 예약", match: (s: FormStatus) => s === "SCHEDULED" },
  { key: "DRAFT", label: "초안", match: (s: FormStatus) => s === "DRAFT" },
  { key: "CLOSED", label: "마감", match: (s: FormStatus) => s === "CLOSED" },
  { key: "ARCHIVED", label: "보관", match: (s: FormStatus) => s === "ARCHIVED" },
] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number]["key"];

function cardMeta(form: FormSummary) {
  const audience = form.audienceLabel ? `${form.audienceLabel} 대상` : form.status === "DRAFT" && form.audienceLabel === null ? "응답 대상 미정" : null;
  const close = form.closeAt ? `${formatDate(form.closeAt)} 마감` : null;
  return [audience, close].filter(Boolean).join(" · ") || "마감일 없음";
}

/** 내가 만든 폼이 아니면 내 역할과 만든 사람 (피그마 H5) */
function cardRoleLine(form: FormSummary) {
  if (form.role === "OWNER") return undefined;
  return [FORM_ROLE_LABEL[form.role], form.owner ? `${form.owner.name} 소유` : null].filter(Boolean).join(" · ");
}

/** 대상 인원을 알면 진행 바와 "응답 N / M명"은 카드가 그린다. 초안은 저장 시각 */
function cardSummary(form: FormSummary) {
  if (form.status === "DRAFT") return `${formatDate(form.updatedAt)} 저장`;
  return form.targetCount ? undefined : `응답 ${form.responseCount}명`;
}

function cardNote(form: FormSummary) {
  if (form.status === "SCHEDULED" && form.openAt) return `${formatDateTime(form.openAt)} 게시`;
  return undefined;
}

/** 피그마 H7 폼 더보기 메뉴. 복제와 템플릿 저장은 서버 API가 없어서 눌러도 되지 않게 막아 둔다 */
function FormMenu({ form, onSaveTemplate }: { form: FormSummary; onSaveTemplate: () => void }) {
  const router = useRouter();
  const confirm = useConfirm();
  const remove = useDeleteForm();
  const duplicate = useDuplicateForm();
  return (
    <>
      <DropdownMenuItem
        onSelect={async () => {
          try {
            const made = await duplicate.mutateAsync(form.id);
            toast("폼을 복제했어요");
            router.push(`/forms/${made.id}`);
          } catch (e) {
            toast(e instanceof ApiError ? e.message : "폼을 복제하지 못했어요");
          }
        }}
      >
        복제
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={onSaveTemplate}>템플릿으로 저장</DropdownMenuItem>
      <DropdownMenuSeparator className="my-1" />
      <DropdownMenuItem
        danger
        onSelect={async () => {
          const ok = await confirm({
            title: "이 폼을 삭제할까요?",
            description: `폼과 응답 ${form.responseCount}개가 지워져요.\n되돌릴 수 없어요.`,
            confirmLabel: "삭제하기",
            danger: true,
          });
          if (!ok) return;
          try {
            await remove.mutateAsync(form.id);
            toast("폼을 삭제했어요");
          } catch (e) {
            toast(e instanceof ApiError ? e.message : "폼을 삭제하지 못했어요");
          }
        }}
      >
        삭제
      </DropdownMenuItem>
    </>
  );
}

/** 피그마 H5: 공유받은 폼 위에 받은 초대를 알린다 */
function InvitationBanner() {
  const { data } = useNotifications();
  const answer = useAnswerInvitation();
  const pending = data?.filter((n) => n.invitationId) ?? [];
  const first = pending[0];
  if (!first) return null;
  return (
    <div className="mb-8 flex items-center justify-between gap-4 rounded-2xl bg-neutral-bg px-6 py-4">
      <div className="min-w-0">
        <p className="text-label">받은 초대 {pending.length}건</p>
        <p className="text-body-small">{first.message}</p>
      </div>
      <Button variant="secondary" disabled={answer.isPending} onClick={() => answer.mutate({ id: first.invitationId!, accept: true })}>
        수락
      </Button>
    </div>
  );
}

function FormGrid({ forms, empty, view }: { forms: FormSummary[]; empty: ReactNode; view: "grid" | "list" }) {
  if (forms.length === 0) return <>{empty}</>;
  if (view === "list") {
    return (
      <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
        {forms.map((form) => (
          <li key={form.id}>
            <Link href={formHref(form)} className="flex items-center gap-4 px-6 py-4 hover:bg-canvas">
              <span className="w-20 shrink-0 text-caption text-text-secondary">{FORM_STATUS_LABEL[form.status]}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body font-semibold">{form.title}</span>
                <span className="block truncate text-body-small text-text-secondary">{cardMeta(form)}</span>
              </span>
              <span className="shrink-0 text-[14px] leading-5 font-medium">{cardNote(form) ?? cardSummary(form)}</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
      {forms.map((form) => (
        <OwnedFormCard key={form.id} form={form} />
      ))}
    </div>
  );
}

/** 메뉴가 닫혀도 템플릿 저장 창이 남도록 창은 카드 바깥에서 연다 */
function OwnedFormCard({ form }: { form: FormSummary }) {
  const [templateOpen, setTemplateOpen] = useState(false);
  const owner = form.role === "OWNER";
  return (
    <>
      <FormCard
        href={formHref(form)}
        status={form.status}
        title={form.title}
        meta={cardMeta(form)}
        roleLine={cardRoleLine(form)}
        summary={cardSummary(form)}
        responseCount={form.responseCount}
        targetCount={form.targetCount ?? undefined}
        note={cardNote(form)}
        menu={owner ? <FormMenu form={form} onSaveTemplate={() => setTemplateOpen(true)} /> : undefined}
      />
      {owner && <SaveTemplateDialog formId={form.id} defaultName={form.title} open={templateOpen} onOpenChange={setTemplateOpen} />}
    </>
  );
}

/** 곧 마감되는 폼 옆 "N명에게 알림 보내기" (피그마 H1, H5). 확인 창과 보내기는 결과 화면과 같다 */
function ReminderButton({ formId, count }: { formId: number; count: number }) {
  const reminder = useSendReminder(formId);
  return (
    <Button variant="secondary" size="sm" className="mt-3" disabled={reminder.pending} onClick={() => reminder.run(count)}>
      {count}명에게 알림 보내기
    </Button>
  );
}

/** 피그마 GSM/Due soon sidebar: 7일 안에 마감되는 폼을 마감 순으로 */
function ClosingSoon({ forms }: { forms: FormSummary[] }) {
  const [now] = useState(() => Date.now());
  const items = useMemo(
    () =>
      forms
        .filter((f) => {
          if (f.status !== "PUBLISHED" || !f.closeAt) return false;
          const left = new Date(f.closeAt).getTime() - now;
          return left > 0 && left <= 7 * 86_400_000;
        })
        .sort((a, b) => new Date(a.closeAt!).getTime() - new Date(b.closeAt!).getTime()),
    [forms, now],
  );

  return (
    <aside className="flex w-full shrink-0 flex-col gap-1 xl:w-[280px]">
      <h2 className="flex gap-1.5 border-b border-border pt-3 pb-4 text-body font-semibold">
        곧 마감되는 폼 <span className="text-text-secondary">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <p className="py-5 text-body-small text-muted">7일 안에 마감되는 폼이 없어요</p>
      ) : (
        <ul>
          {items.map((form) => {
            const urgent = new Date(form.closeAt!).getTime() - now <= 86_400_000;
            return (
              <li key={form.id} className="border-b border-border py-5">
                <Link href={formHref(form)} className="flex flex-col gap-1.5 hover:underline">
                  <span className={cn("text-caption", urgent ? "text-error" : "text-text-secondary")}>
                    {formatDue(form.closeAt!, now)} 마감
                  </span>
                  <span className="text-label">{form.title}</span>
                </Link>
                {form.role !== "VIEWER" && form.sendableCount ? <ReminderButton formId={form.id} count={form.sendableCount} /> : null}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}

function StatusFilterMenu({
  value,
  onChange,
  forms,
}: {
  value: StatusFilter;
  onChange: (v: StatusFilter) => void;
  forms: FormSummary[];
}) {
  const current = STATUS_FILTERS.find((f) => f.key === value)!;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex h-10 w-[122px] items-center gap-2 rounded-md border border-border-input bg-surface px-4 text-body outline-none">
        <span className="flex-1 truncate text-left">{value === "ALL" ? "상태 전체" : current.label}</span>
        <ChevronDown className="size-5 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="flex w-[200px] flex-col gap-0.5">
        {STATUS_FILTERS.map((f) => {
          const selected = f.key === value;
          return (
            <DropdownMenuItem
              key={f.key}
              onSelect={() => onChange(f.key)}
              className={cn(
                "justify-between px-4 text-[14px] leading-5",
                selected ? "bg-tint font-semibold text-text data-[highlighted]:bg-tint" : "font-medium text-text-secondary",
              )}
            >
              <span>{f.label}</span>
              <span className="text-caption text-text">{forms.filter((x) => f.match(x.status)).length}</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function Home() {
  const keyword = useSearchParams().get("keyword")?.trim() || undefined;
  const { data, isPending, error, refetch } = useForms("all", keyword);
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [view, setView] = useState<"grid" | "list">("grid");
  const blank = useStartBlankForm();

  const all = data?.items ?? [];
  const match = STATUS_FILTERS.find((f) => f.key === status)!.match;
  const visible = all.filter((f) => match(f.status));
  const owned = visible.filter((f) => f.role === "OWNER");
  const shared = visible.filter((f) => f.role !== "OWNER");
  // 폼이 하나도 없으면 필터와 보기 전환은 숨기고, 새 폼 만들기를 보조 버튼으로 내린다 (피그마 H2)
  const nothing = !isPending && all.length === 0;
  const ownedEmpty =
    status === "ALL" ? (
      <EmptyState
        className="pt-[224px]"
        title="아직 만든 폼이 없어요"
        body="빈 폼으로 시작해 보세요."
        action={
          <Button disabled={blank.pending} onClick={() => void blank.start()}>
            빈 폼 만들기
          </Button>
        }
      />
    ) : (
      <EmptyState className="pt-40" title="조건에 맞는 폼이 없어요" body="다른 상태를 골라 보세요." />
    );

  return (
    <>
      <AppHeader />
      <main className="flex w-full flex-1 justify-center px-5 sm:px-10 pt-12 pb-20">
        <div className="w-full max-w-[1200px]">
          {error ? (
            <div className="py-20 text-center">
              <p className="text-body">폼 목록을 불러오지 못했어요</p>
              <button type="button" onClick={() => refetch()} className="mt-3 text-label text-brand hover:text-brand-hover">
                다시 시도
              </button>
            </div>
          ) : keyword ? (
            <section>
              <h1 className="text-h1">‘{keyword}’ 검색 결과</h1>
              {isPending ? (
                <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2" aria-busy="true">
                  {[0, 1].map((i) => (
                    <div key={i} className="h-56 animate-pulse rounded-2xl bg-disabled" />
                  ))}
                </div>
              ) : (
                <div className="mt-8">
                  <FormGrid
                    forms={all}
                    view="grid"
                    empty={<EmptyState className="pt-[275px]" title="일치하는 폼이 없어요" body="다른 단어로 검색해 보세요." />}
                  />
                </div>
              )}
            </section>
          ) : (
            <div className="flex flex-col gap-20 xl:flex-row">
              <Tabs defaultValue="owned" className="flex min-w-0 flex-1 flex-col gap-8">
                <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pb-0">
                  <TabsList className="self-stretch border-b-0">
                    <TabsTrigger value="owned">내가 만든 폼</TabsTrigger>
                    <TabsTrigger value="joined">참여한 폼</TabsTrigger>
                    <TabsTrigger value="shared">공유받은 폼</TabsTrigger>
                  </TabsList>
                  <div className="flex items-center gap-2 max-sm:justify-end">
                    {!nothing && <StatusFilterMenu value={status} onChange={setStatus} forms={all} />}
                    <div className={cn("relative flex rounded-md bg-neutral-bg", nothing && "hidden")} role="group" aria-label="보기 방식">
                      <span
                        aria-hidden
                        className={cn(
                          "pointer-events-none absolute left-0 top-0 size-10 rounded-md border border-border bg-surface transition-transform duration-200 ease-out motion-reduce:transition-none",
                          view === "list" && "translate-x-10",
                        )}
                      />
                      {(
                        [
                          ["grid", LayoutGrid, "카드 보기"],
                          ["list", List, "목록 보기"],
                        ] as const
                      ).map(([key, Icon, label]) => (
                        <button
                          key={key}
                          type="button"
                          aria-label={label}
                          aria-pressed={view === key}
                          onClick={() => setView(key)}
                          className={cn(
                            "relative grid size-10 place-items-center rounded-md transition-colors duration-200",
                            view === key ? "text-text" : "text-text-secondary hover:text-text",
                          )}
                        >
                          <Icon className="size-[18px]" />
                        </button>
                      ))}
                    </div>
                    <CreateFormDialog>
                      <Button size="sm" variant={nothing ? "secondary" : "primary"}>
                        <Plus className="size-4" />새 폼 만들기
                      </Button>
                    </CreateFormDialog>
                  </div>
                </div>
                {isPending ? (
                  <div className="grid grid-cols-1 gap-8 md:grid-cols-2" aria-busy="true">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="h-56 animate-pulse rounded-2xl bg-disabled" />
                    ))}
                  </div>
                ) : (
                  <>
                    <TabsContent value="owned">
                      <FormGrid forms={owned} view={view} empty={ownedEmpty} />
                    </TabsContent>
                    <TabsContent value="joined">
                      <JoinedForms view={view} empty={<EmptyState className="pt-40" title="참여한 폼이 없어요" body="응답한 폼이 여기에 모여요." />} />
                    </TabsContent>
                    <TabsContent value="shared">
                      <InvitationBanner />
                      <FormGrid forms={shared} view={view} empty={<EmptyState className="pt-40" title="공유받은 폼이 없어요" body="초대받은 폼이 여기에 모여요." />} />
                    </TabsContent>
                  </>
                )}
              </Tabs>
              {!nothing && <ClosingSoon forms={all} />}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
