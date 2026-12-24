"use client";

import { ArrowLeft, Check, ChevronDown, ChevronUp, List, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select } from "@/components/ui/select";
import { formatAnswer, isEmpty } from "@/lib/answers";
import type { FormEditor } from "@/lib/editor";
import type { Question } from "@/lib/form-types";
import { formatDateTime } from "@/lib/format";
import { errorMessage } from "@/lib/publishing";
import { useResponses, type ResponseFilter, type ResponseRow } from "@/lib/results";
import { cn } from "@/lib/utils";

const SIZE = 10;
/** 피그마 GSM/Field 선택칸을 도구 막대 높이(40)로 줄인 것: 글자 16, 좌우 16 */
const field = "w-auto px-4 text-body font-normal";

/** 피그마 GSM/Badge (점 없이 글자만) */
const Badge = ({ children }: { children: string }) => <span className="flex h-7 items-center text-badge text-neutral">{children}</span>;
const GRADES = [1, 2, 3];
const CLASSES = [1, 2, 3, 4];

/** 2412 → 2학년 4반 12번 */
const describeStudent = (n: number) => `${Math.floor(n / 1000)}학년 ${Math.floor(n / 100) % 10}반 ${n % 100}번`;
const nameOf = (row: ResponseRow) => row.respondent?.name ?? "익명";
const statusOf = (row: ResponseRow, application?: boolean) =>
  row.status === "CANCELLED" ? "취소됨" : application ? "접수됨" : row.updatedAt ? "수정됨" : "제출";

/** 피그마 V2 결과 · 개별 응답 + V4 개별 응답 상세 */
export function ResponsesTab({ editor, formId, application, counts }: { editor: FormEditor; formId: number; application?: boolean; counts?: { active: number; cancelled: number } }) {
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [filter, setFilter] = useState<ResponseFilter>({ sort: "submittedAt" });
  const [columns, setColumns] = useState<Columns>(DEFAULT_COLUMNS);
  /** 상세 보기 중인 응답의 전체 순번 (0부터). null이면 목록 */
  const [detail, setDetail] = useState<number | null>(null);
  const query = useResponses(formId, page, SIZE, filter);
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

  const anonymous = data.items.length > 0 && data.items.every((r) => !r.respondent);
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
              <Select
                size="sm"
                aria-label="학년"
                className={cn(field, "w-[122px]")}
                value={String(filter.grade ?? "all")}
                onValueChange={(v) => changeFilter({ grade: v === "all" ? undefined : Number(v) })}
                options={[{ value: "all", label: "학년 전체" }, ...GRADES.map((g) => ({ value: String(g), label: `${g}학년` }))]}
              />
              <Select
                size="sm"
                aria-label="반"
                className={cn(field, "w-[108px]")}
                value={String(filter.classNum ?? "all")}
                onValueChange={(v) => changeFilter({ classNum: v === "all" ? undefined : Number(v) })}
                options={[{ value: "all", label: "반 전체" }, ...CLASSES.map((c) => ({ value: String(c), label: `${c}반` }))]}
              />
            </>
          )}
          <Select
            size="sm"
            aria-label="상태"
            className={cn(field, "w-[122px]")}
            value={filter.status ?? "all"}
            onValueChange={(v) => changeFilter({ status: v === "all" ? undefined : (v as ResponseFilter["status"]) })}
            options={[
              { value: "all", label: "상태 전체" },
              { value: "SUBMITTED", label: application ? "접수됨" : "제출" },
              ...(application ? [{ value: "CANCELLED", label: "취소됨" }] : [{ value: "EDITED", label: "수정됨" }]),
            ]}
          />
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-caption text-text-secondary">
            {application && counts ? `접수 ${counts.active}명, 취소 ${counts.cancelled}명` : `${total}명`}
          </span>
          <ColumnPicker questions={questions} value={columns} onChange={setColumns} anonymous={anonymous} />
        </div>
      </div>

      {total === 0 ? (
        <p className="rounded-2xl border border-border bg-surface py-16 text-center text-body-small text-muted">
          {filter.q || filter.grade || filter.classNum || filter.status ? "조건에 맞는 응답이 없어요" : "아직 응답이 없어요"}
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
                    제출 시각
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

function Pagination({ page, lastPage, onChange }: { page: number; lastPage: number; onChange: (page: number) => void }) {
  const start = Math.max(1, Math.min(page - 2, lastPage - 4));
  const pages = Array.from({ length: Math.min(5, lastPage) }, (_, i) => start + i);
  return (
    <nav aria-label="페이지" className="flex items-center justify-center gap-1">
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        이전
      </Button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          aria-current={p === page ? "page" : undefined}
          className={cn(
            "flex h-10 min-w-10 items-center justify-center rounded-md px-4 text-[14px] leading-5 font-medium",
            p === page ? "bg-brand text-surface" : "hover:bg-disabled",
          )}
          onClick={() => onChange(p)}
        >
          {p}
        </button>
      ))}
      <Button variant="secondary" size="sm" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>
        다음
      </Button>
    </nav>
  );
}

function ResponseDetail({
  row,
  questions,
  index,
  total,
  onBack,
  onPrev,
  onNext,
}: {
  row: ResponseRow | undefined;
  questions: Question[];
  index: number;
  total: number;
  onBack: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <Button variant="secondary" onClick={onBack}>
          <ArrowLeft className="size-4" />
          목록으로
        </Button>
        <span className="mr-2 ml-auto text-body-small text-text-secondary">
          {index + 1} / {total}
        </span>
        <Button variant="secondary" size="sm" disabled={!onPrev} onClick={onPrev}>
          이전 응답
        </Button>
        <Button variant="secondary" size="sm" disabled={!onNext} onClick={onNext}>
          다음 응답
        </Button>
      </div>

      {!row ? (
        <p className="py-16 text-center text-body-small text-muted">불러오는 중…</p>
      ) : (
        <div className="flex flex-col items-stretch gap-6 lg:flex-row lg:items-start">
          <section className="min-w-0 flex-1 rounded-2xl border border-border bg-surface px-5 py-8 sm:px-10">
            <h2 className="border-b border-border pb-3 text-h3">답변</h2>
            <dl>
              {questions.map((q) => {
                const value = row.answers[q.id];
                return (
                  <div key={q.id} className="flex flex-col gap-1 border-b border-border py-5 last:border-b-0">
                    <dt className="text-caption text-text-secondary">{q.title}</dt>
                    <dd className={cn("text-body whitespace-pre-wrap", isEmpty(value) && "text-body-small text-muted")}>
                      {isEmpty(value) ? "응답하지 않음" : formatAnswer(q, value)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <aside className="flex w-full shrink-0 lg:sticky lg:top-24 lg:w-[336px] flex-col rounded-2xl border border-border bg-surface px-5 py-8 sm:px-10">
            <div className="flex items-center gap-3 border-b border-border pb-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral-bg text-caption text-text-secondary">
                {nameOf(row).slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-h3">{nameOf(row)}</p>
                {row.respondent && <p className="text-body-small text-text-secondary">{describeStudent(row.respondent.studentNumber)}</p>}
              </div>
            </div>
            <dl className="flex flex-col gap-3 pt-4 text-body-small">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">상태</dt>
                <dd><Badge>{statusOf(row)}</Badge></dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">처음 제출</dt>
                <dd>{formatDateTime(row.submittedAt)}</dd>
              </div>
              {row.updatedAt && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">마지막 수정</dt>
                  <dd>{formatDateTime(row.updatedAt)}</dd>
                </div>
              )}
            </dl>
          </aside>
        </div>
      )}
    </div>
  );
}
