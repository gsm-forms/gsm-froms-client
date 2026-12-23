"use client";

import { Check, ChevronDown, LayoutGrid, List, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { CreateFormDialog } from "@/components/create-form-dialog";
import { FormCard } from "@/components/form-card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FORM_STATUS_LABEL, type FormStatus } from "@/lib/form-status";
import { formatDate, formatDateTime, formatDue } from "@/lib/format";
import { FORM_ROLE_LABEL, useForms, type FormSummary } from "@/lib/forms";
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
  const role = form.role === "OWNER" ? null : FORM_ROLE_LABEL[form.role];
  const close = form.closeAt ? `${formatDate(form.closeAt)} 마감` : null;
  return [role, close].filter(Boolean).join(" · ") || "마감일 없음";
}

function cardSummary(form: FormSummary) {
  if (form.status === "DRAFT") return `${formatDate(form.updatedAt)} 저장`;
  return `응답 ${form.responseCount}명`;
}

function cardNote(form: FormSummary) {
  if (form.status === "SCHEDULED" && form.openAt) return `${formatDateTime(form.openAt)} 게시`;
  return undefined;
}

function FormGrid({ forms, empty, view }: { forms: FormSummary[]; empty: string; view: "grid" | "list" }) {
  if (forms.length === 0) {
    return <p className="py-20 text-center text-body-small text-muted">{empty}</p>;
  }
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
        <FormCard
          key={form.id}
          href={formHref(form)}
          status={form.status}
          title={form.title}
          meta={cardMeta(form)}
          summary={cardSummary(form)}
          note={cardNote(form)}
        />
      ))}
    </div>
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
      <DropdownMenuTrigger className="group flex h-10 w-[122px] items-center gap-2 rounded-md border border-border-input bg-surface px-4 text-body outline-none data-[state=open]:border-brand">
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
              <span className="flex items-center gap-2">
                {f.label}
                {selected && <Check className="size-4" aria-hidden />}
              </span>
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

  const all = data?.items ?? [];
  const match = STATUS_FILTERS.find((f) => f.key === status)!.match;
  const visible = all.filter((f) => match(f.status));
  const owned = visible.filter((f) => f.role === "OWNER");
  const shared = visible.filter((f) => f.role !== "OWNER");

  return (
    <>
      <AppHeader />
      <main className="flex w-full flex-1 justify-center px-10 pt-12 pb-20">
        <div className="w-full max-w-[1200px]">
          {keyword && <h1 className="mb-8 text-h1">“{keyword}” 검색 결과</h1>}
          {error ? (
            <div className="py-20 text-center">
              <p className="text-body">폼 목록을 불러오지 못했어요</p>
              <button type="button" onClick={() => refetch()} className="mt-3 text-label text-brand hover:text-brand-hover">
                다시 시도
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-20 xl:flex-row">
              <Tabs defaultValue="owned" className="flex min-w-0 flex-1 flex-col gap-8">
                <div className="flex items-center justify-between gap-4 border-b border-border">
                  <TabsList className="self-stretch border-b-0">
                    <TabsTrigger value="owned">내가 만든 폼</TabsTrigger>
                    <TabsTrigger value="joined">참여한 폼</TabsTrigger>
                    <TabsTrigger value="shared">공유받은 폼</TabsTrigger>
                  </TabsList>
                  <div className="flex items-center gap-2">
                    <StatusFilterMenu value={status} onChange={setStatus} forms={all} />
                    <div className="relative flex rounded-md bg-neutral-bg" role="group" aria-label="보기 방식">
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
                      <Button size="sm">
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
                      <FormGrid
                        forms={owned}
                        view={view}
                        empty={keyword ? "검색 결과가 없어요" : "아직 만든 폼이 없어요. 새 폼을 만들어 보세요"}
                      />
                    </TabsContent>
                    <TabsContent value="joined">
                      {/* 서버에 내가 응답한 폼 목록 API가 아직 없다 */}
                      <p className="py-20 text-center text-body-small text-muted">참여한 폼 목록은 준비 중이에요</p>
                    </TabsContent>
                    <TabsContent value="shared">
                      <FormGrid forms={shared} view={view} empty={keyword ? "검색 결과가 없어요" : "공유받은 폼이 없어요"} />
                    </TabsContent>
                  </>
                )}
              </Tabs>
              <ClosingSoon forms={all} />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
