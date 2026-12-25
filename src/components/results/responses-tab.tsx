"use client";

import { Check, ChevronDown, ChevronUp, List, Search } from "lucide-react";
import { useState } from "react";
import { Pagination } from "@/components/results/pagination";
import { Badge, nameOf, ResponseDetail, statusOf } from "@/components/results/response-detail";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatAnswer, isEmpty } from "@/lib/answers";
import type { FormEditor } from "@/lib/editor";
import type { Question } from "@/lib/form-types";
import { formatDateTime } from "@/lib/format";
import { errorMessage } from "@/lib/publishing";
import { useCanceledCount, useResponses, useSubmissions, type ResponseFilter } from "@/lib/results";
import { cn } from "@/lib/utils";

const SIZE = 10;

/** 피그마 V2 결과 · 개별 응답, V7 신청 명단 */
export function ResponsesTab({ editor, formId, application }: { editor: FormEditor; formId: number; application?: boolean }) {
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [filter, setFilter] = useState<ResponseFilter>({ sort: "submittedAt" });
  const [columns, setColumns] = useState<Columns>(DEFAULT_COLUMNS);
  /** 상세 보기 중인 응답의 전체 순번 (0부터). null이면 목록 */
  const [detail, setDetail] = useState<number | null>(null);
  const query = useResponses(formId, page, SIZE, filter);
  const canceled = useCanceledCount(formId, !!application).data;
  // 고를 수 있는 학년·반은 대상 명단에서 온다. 명단이 없으면 1~3학년 1~4반
  const classes = useSubmissions(formId).data?.classes ?? [];
  const options = (values: number[], fallback: number[]) => (values.length ? [...new Set(values)].sort((a, b) => a - b) : fallback);
  const grades = options(classes.map((c) => c.grade), [1, 2, 3]);
  const classNums = options(classes.filter((c) => !filter.grade || c.grade === filter.grade).map((c) => c.classNum), [1, 2, 3, 4]);
  // 필터 결과가 비어도 알 수 있게 폼 설정으로 본다
  const anonymous = !!editor.form && editor.form.settings.anonymity !== "NAMED";
  const filtered = !!(filter.q || filter.grade || filter.classNum || filter.status);
  const { data, error, isPending } = query;
  const questions = editor.sections.flatMap((s) => editor.questionsOf(s.id));

  const changeFilter = (patch: Partial<ResponseFilter>) => {
    setFilter((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  if (isPending) return <p className="py-16 text-center text-body-small text-muted">불러오는 중…</p>;
  if (error || !data) return <p className="py-16 text-center text-body-small text-error">{errorMessage(error)}</p>;
  const total = data.meta.totalCount;
  const lastPage = Math.max(1, Math.ceil(total / SIZE));

  if (detail !== null) {
    const row = query.isPlaceholderData ? undefined : data.items[detail - (page - 1) * SIZE];
    const go = (index: number) => {
      setDetail(index);
      setPage(Math.floor(index / SIZE) + 1);
    };
    return (
      <ResponseDetail
        formId={formId}
        application={application}
        row={row}
        questions={questions}
        index={detail}
        total={total}
        onBack={() => setDetail(null)}
        onPrev={detail > 0 ? () => go(detail - 1) : undefined}
        onNext={detail < total - 1 ? () => go(detail + 1) : undefined}
      />
    );
  }

  const shown = questions.filter((q) => columns.questions.includes(q.id));
  const col = { number: !anonymous && columns.base.studentNumber, time: columns.base.submittedAt, status: columns.base.status };
  const sortAsc = filter.sort !== "-submittedAt";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {!anonymous && (
            <>
              <form
                className="flex h-10 w-[260px] items-center gap-2 rounded-md border border-border-input bg-surface px-4 focus-within:border-brand"
                onSubmit={(e) => {
                  e.preventDefault();
                  changeFilter({ q: keyword.trim() || undefined });
                }}
              >
                <Search className="size-5 shrink-0 text-text" aria-hidden />
                <input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onBlur={() => changeFilter({ q: keyword.trim() || undefined })}
                  placeholder="이름 또는 학번"
                  aria-label="이름 또는 학번 검색"
                  className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-placeholder"
                />
              </form>
              <FilterMenu
                all="학년 전체"
                value={filter.grade}
                options={grades.map((g) => ({ value: g, label: `${g}학년` }))}
                onChange={(grade) => changeFilter({ grade, classNum: undefined })}
              />
              <FilterMenu all="반 전체" value={filter.classNum} options={classNums.map((c) => ({ value: c, label: `${c}반` }))} onChange={(classNum) => changeFilter({ classNum })} />
            </>
          )}
          <FilterMenu
            all="상태 전체"
            value={filter.status}
            options={
              application
                ? [{ value: "CANCELED" as const, label: "취소됨" }]
                : [
                    { value: "SUBMITTED" as const, label: "제출" },
                    { value: "EDITED" as const, label: "수정됨" },
                    { value: "CANCELED" as const, label: "취소됨" },
                  ]
            }
            onChange={(status) => changeFilter({ status })}
          />
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-caption text-text-secondary">
            {application && !filtered && canceled !== undefined ? `접수 ${total}명, 취소 ${canceled}명` : `${total}명`}
          </span>
          <ColumnPicker questions={questions} value={columns} onChange={setColumns} anonymous={anonymous} />
        </div>
      </div>

      {total === 0 ? (
        <p className="rounded-2xl border border-border bg-surface py-16 text-center text-body-small text-muted">
          {filtered ? "조건에 맞는 응답이 없어요" : "아직 응답이 없어요"}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          {/* 피그마 GSM/Table header · GSM/Table row: 좌우 32, 열 사이 16, 학번 100 · 제출 시각 220 · 상태 140 · 관리 100 */}
          <table className="w-full min-w-max">
            <thead>
              <tr className="flex h-12 items-center gap-4 border-b border-border bg-canvas px-8 text-left text-[14px] leading-5 font-medium text-text-secondary">
                <th className="min-w-[120px] flex-1 font-medium">이름</th>
                {col.number && <th className="w-[100px] shrink-0 font-medium">학번</th>}
                {col.time && (
<th className="w-[220px] shrink-0 font-medium">
                  <button
                    type="button"
                    className="flex items-center gap-1 text-text"
                    onClick={() => changeFilter({ sort: sortAsc ? "-submittedAt" : "submittedAt" })}
                    aria-label={`제출 시각 ${sortAsc ? "오래된 순" : "최신 순"}, 눌러서 순서 바꾸기`}
                  >
                    {application ? "접수 시각" : "제출 시각"}
                    {sortAsc ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                  </button>
                </th>
)}
                {shown.map((q) => (
                  <th key={q.id} className="w-[200px] shrink-0 truncate font-medium">
                    {q.title}
                  </th>
                ))}
                {col.status && <th className="w-[140px] shrink-0 font-medium">상태</th>}
                <th className="w-[100px] shrink-0 pr-5 text-right font-medium">관리</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((row, i) => (
                <tr key={row.id} className="flex h-14 items-center gap-4 border-b border-border px-8 text-body-small last:border-b-0">
                  <td className="min-w-[120px] flex-1 truncate">{nameOf(row)}</td>
                  {col.number && <td className="w-[100px] shrink-0 text-text-secondary">{row.respondent?.studentNumber ?? "—"}</td>}
                  {col.time && <td className="w-[220px] shrink-0 text-text-secondary">{formatDateTime(row.submittedAt)}</td>}
                  {shown.map((q) => (
                    <td key={q.id} className="w-[200px] shrink-0 truncate text-text-secondary">
                      {isEmpty(row.answers[q.id]) ? "—" : formatAnswer(q, row.answers[q.id])}
                    </td>
                  ))}
                  {col.status && (
<td className="w-[140px] shrink-0">
<Badge>{statusOf(row, application)}</Badge>
</td>
)}
                  <td className="flex w-[100px] shrink-0 justify-end">
                    <Button variant="ghost" className="font-medium" onClick={() => setDetail((page - 1) * SIZE + i)}>
                      보기
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {lastPage > 1 && <Pagination page={page} lastPage={lastPage} onChange={setPage} />}
    </div>
  );
}

/** 피그마 V2의 학년·반·상태 고르기 */
function FilterMenu<T extends string | number>({ all, value, options, onChange }: { all: string; value: T | undefined; options: { value: T; label: string }[]; onChange: (value: T | undefined) => void }) {
  const items = [{ value: undefined, label: all }, ...options];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex h-10 items-center gap-2 rounded-md border border-border-input bg-surface px-4 text-body outline-none focus-visible:border-brand">
        {items.find((o) => o.value === value)?.label ?? all}
        <ChevronDown className="size-5 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="flex max-h-[var(--radix-dropdown-menu-content-available-height)] w-[160px] flex-col gap-0.5 overflow-y-auto">
        {items.map((o) => (
          <DropdownMenuItem
            key={o.label}
            onSelect={() => onChange(o.value)}
            className={cn("px-4 text-[14px] leading-5", o.value === value ? "bg-tint font-semibold text-text data-[highlighted]:bg-tint" : "font-medium text-text-secondary")}
          >
            {o.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type BaseColumn = "studentNumber" | "submittedAt" | "status";
type Columns = { base: Record<BaseColumn, boolean>; questions: number[] };
const DEFAULT_COLUMNS: Columns = { base: { studentNumber: true, submittedAt: true, status: true }, questions: [] };
const BASE_LABEL: Record<BaseColumn, string> = { studentNumber: "학번", submittedAt: "제출 시각", status: "상태" };

/** 피그마 V2-1 결과 · 개별 응답 · 열 선택 */
function ColumnPicker({ questions, value, onChange, anonymous }: { questions: Question[]; value: Columns; onChange: (c: Columns) => void; anonymous: boolean }) {
  const item = "h-10 gap-3 px-3 data-[highlighted]:bg-disabled";
  const box = (on: boolean, locked?: boolean) => (
    <span
      className={cn(
        "grid size-4 shrink-0 place-items-center rounded-sm border",
        locked ? "border-border-strong text-muted" : on ? "border-brand text-brand" : "border-border-strong",
      )}
      aria-hidden
    >
      {on && <Check className="size-3" strokeWidth={3} />}
    </span>
  );
  const keep = (e: Event) => e.preventDefault();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm">
          <List className="size-4" />
          열 선택
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[var(--radix-dropdown-menu-content-available-height)] w-[280px] overflow-y-auto p-0">
        <div className="flex h-[52px] items-center justify-between border-b border-border px-4">
          <span className="text-label">표시할 열</span>
          <button type="button" className="text-body-small text-text-secondary hover:text-text" onClick={() => onChange(DEFAULT_COLUMNS)}>
            기본값
          </button>
        </div>
        <div className="border-b border-border p-1.5">
          <p className="px-3 pt-2 pb-1 text-caption text-muted">기본 정보</p>
          <DropdownMenuItem className={item} disabled onSelect={keep}>
            {box(true, true)}
            <span className="flex-1">이름</span>
            <span className="text-caption text-muted">항상 표시</span>
          </DropdownMenuItem>
          {(Object.keys(BASE_LABEL) as BaseColumn[])
            .filter((k) => !(anonymous && k === "studentNumber"))
            .map((k) => (
              <DropdownMenuItem
                key={k}
                className={item}
                role="menuitemcheckbox"
                aria-checked={value.base[k]}
                onSelect={(e) => {
                  keep(e);
                  onChange({ ...value, base: { ...value.base, [k]: !value.base[k] } });
                }}
              >
                {box(value.base[k])}
                {BASE_LABEL[k]}
              </DropdownMenuItem>
            ))}
        </div>
        <div className="p-1.5">
          <p className="px-3 pt-2 pb-1 text-caption text-muted">문항</p>
          {questions.map((q, i) => {
            const on = value.questions.includes(q.id);
            return (
              <DropdownMenuItem
                key={q.id}
                className={item}
                role="menuitemcheckbox"
                aria-checked={on}
                onSelect={(e) => {
                  keep(e);
                  onChange({ ...value, questions: on ? value.questions.filter((id) => id !== q.id) : [...value.questions, q.id] });
                }}
              >
                {box(on)}
                <span className="min-w-0 flex-1 truncate">
                  {i + 1}. {q.title}
                </span>
              </DropdownMenuItem>
            );
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
