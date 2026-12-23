"use client";

import { LayoutGrid, List, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { CreateFormDialog } from "@/components/create-form-dialog";
import { FormCard } from "@/components/form-card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FORM_STATUSES, FORM_STATUS_LABEL, type FormStatus } from "@/lib/form-status";
import { formatDate, formatDateTime, formatRemaining } from "@/lib/format";
import { FORM_ROLE_LABEL, useForms, type FormSummary } from "@/lib/forms";
import { cn } from "@/lib/utils";

const formHref = (form: FormSummary) => `/forms/${form.id}`;

function cardMeta(form: FormSummary) {
  const role = form.role === "OWNER" ? null : FORM_ROLE_LABEL[form.role];
  const close = form.closeAt ? `${formatDate(form.closeAt)} 마감` : null;
  return [role, close].filter(Boolean).join(" · ") || "마감일 없음";
}

function cardNote(form: FormSummary) {
  if (form.status === "SCHEDULED" && form.openAt) return `${formatDateTime(form.openAt)} 게시`;
  if (form.status === "DRAFT") return `${formatDate(form.updatedAt)} 수정`;
  return undefined;
}

function FormGrid({ forms, empty, view }: { forms: FormSummary[]; empty: string; view: "grid" | "list" }) {
  if (forms.length === 0) {
    return <p className="py-20 text-center text-body-small text-muted">{empty}</p>;
  }
  if (view === "list") {
    return (
      <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
        {forms.map((form) => (
          <li key={form.id}>
            <Link href={formHref(form)} className="flex items-center gap-4 px-5 py-4 hover:bg-canvas">
              <span className="w-20 shrink-0 text-caption text-muted">{FORM_STATUS_LABEL[form.status]}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body-small font-semibold">{form.title}</span>
                <span className="block truncate text-caption text-text-secondary">{cardMeta(form)}</span>
              </span>
              <span className="shrink-0 text-caption text-text-secondary">{cardNote(form)}</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      {forms.map((form) => (
        <FormCard
          key={form.id}
          href={formHref(form)}
          status={form.status}
          title={form.title}
          meta={cardMeta(form)}
          note={cardNote(form)}
        />
      ))}
    </div>
  );
}

function ClosingSoon({ forms }: { forms: FormSummary[] }) {
  const [now] = useState(() => Date.now());
  const items = useMemo(() => {
    return forms
      .filter((f) => f.status === "PUBLISHED" && f.closeAt && new Date(f.closeAt).getTime() > now)
      .sort((a, b) => new Date(a.closeAt!).getTime() - new Date(b.closeAt!).getTime())
      .slice(0, 5)
      .map((f) => ({ form: f, remaining: formatRemaining(f.closeAt!, now)! }));
  }, [forms, now]);

  return (
    <aside className="w-full shrink-0 xl:w-[280px]">
      <h2 className="text-h3 font-semibold">곧 마감되는 폼</h2>
      {items.length === 0 ? (
        <p className="mt-4 text-body-small text-muted">마감이 다가오는 폼이 없어요</p>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-surface">
          {items.map(({ form, remaining }) => (
            <li key={form.id}>
              <Link href={formHref(form)} className="block px-4 py-3 hover:bg-canvas">
                <p className="truncate text-body-small font-medium">{form.title}</p>
                <p className="text-caption text-warning">{remaining}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

export default function Home() {
  const keyword = useSearchParams().get("keyword")?.trim() || undefined;
  const { data, isPending, error, refetch } = useForms("all", keyword);
  const [status, setStatus] = useState<FormStatus | "ALL">("ALL");
  const [view, setView] = useState<"grid" | "list">("grid");

  const visible = data?.items.filter((f) => status === "ALL" || f.status === status) ?? [];
  const owned = visible.filter((f) => f.role === "OWNER");
  const shared = visible.filter((f) => f.role !== "OWNER");

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-10 py-10 xl:px-0">
        <div className="flex items-center justify-between">
          <h1 className="text-h1">{keyword ? `“${keyword}” 검색 결과` : "내 폼"}</h1>
          <CreateFormDialog>
            <Button size="md">
              <Plus className="size-5" />새 폼 만들기
            </Button>
          </CreateFormDialog>
        </div>

        {error ? (
          <div className="py-20 text-center">
            <p className="text-body">폼 목록을 불러오지 못했어요</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-3 text-label text-brand hover:text-brand-hover"
            >
              다시 시도
            </button>
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-10 xl:flex-row">
            <Tabs defaultValue="owned" className="min-w-0 flex-1">
              <div className="flex items-end justify-between gap-4">
                <TabsList className="flex-1">
                  <TabsTrigger value="owned">내가 만든 폼</TabsTrigger>
                  <TabsTrigger value="joined">참여한 폼</TabsTrigger>
                  <TabsTrigger value="shared">공유받은 폼</TabsTrigger>
                </TabsList>
                <div className="flex items-center gap-2 pb-2">
                  <select
                    aria-label="상태"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as FormStatus | "ALL")}
                    className="h-10 rounded-md border border-border-input bg-surface px-3 text-body-small"
                  >
                    <option value="ALL">상태 전체</option>
                    {FORM_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {FORM_STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                  <div className="flex rounded-md border border-border-input bg-surface p-0.5" role="group" aria-label="보기 방식">
                    {(
                      [
                        ["grid", LayoutGrid, "격자로 보기"],
                        ["list", List, "목록으로 보기"],
                      ] as const
                    ).map(([key, Icon, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-label={label}
                        aria-pressed={view === key}
                        onClick={() => setView(key)}
                        className={cn("grid size-9 place-items-center rounded-sm", view === key ? "bg-disabled" : "hover:bg-canvas")}
                      >
                        <Icon className="size-5" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-6">
                {isPending ? (
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="h-56 animate-pulse rounded-lg bg-disabled" />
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
                      <p className="py-20 text-center text-body-small text-muted">
                        참여한 폼 목록은 준비 중이에요
                      </p>
                    </TabsContent>
                    <TabsContent value="shared">
                      <FormGrid
                        forms={shared}
                        view={view}
                        empty={keyword ? "검색 결과가 없어요" : "공유받은 폼이 없어요"}
                      />
                    </TabsContent>
                  </>
                )}
              </div>
            </Tabs>
            <ClosingSoon forms={data?.items ?? []} />
          </div>
        )}
      </main>
    </>
  );
}
