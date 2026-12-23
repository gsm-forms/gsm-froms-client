"use client";

import { ArrowDown, ArrowUp, CalendarDays, Check, Clock, Upload } from "lucide-react";
import type { AnswerValue } from "@/lib/answers";
import type { Question } from "@/lib/form-types";
import { cn } from "@/lib/utils";

type Props = {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue | undefined) => void;
  error?: string;
  /** 질문 번호 (섹션 안에서 보이는 순서) */
  number: number;
};

const field =
  "h-12 w-full rounded-md border border-border-input bg-surface px-4 text-body text-text placeholder:text-placeholder hover:border-border-strong focus-visible:border-brand aria-[invalid=true]:border-error";

function ChoiceRow({ checked, multi, label, onClick }: { checked: boolean; multi: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={checked}
      onClick={onClick}
      className={cn(
        "flex h-14 w-full items-center gap-3 rounded-md border px-5 text-left text-body",
        checked ? "border-brand-subtle bg-tint" : "border-border bg-surface hover:border-border-strong",
      )}
    >
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center border",
          multi ? "rounded-sm" : "rounded-full",
          checked ? "border-brand bg-brand text-white" : "border-border-strong",
        )}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      {label}
    </button>
  );
}

function Input({ q, value, onChange, error }: Omit<Props, "number" | "question"> & { q: Question }) {
  const invalid = error ? true : undefined;
  switch (q.type) {
    case "SHORT_TEXT":
      return (
        <input
          className={cn(field, "max-w-[420px]")}
          aria-label={q.title}
          aria-invalid={invalid}
          placeholder="답변을 입력해 주세요"
          maxLength={typeof q.validation?.maxLength === "number" ? q.validation.maxLength : undefined}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "LONG_TEXT":
      return (
        <textarea
          className={cn(field, "h-32 resize-y py-3")}
          aria-label={q.title}
          aria-invalid={invalid}
          placeholder="답변을 입력해 주세요"
          maxLength={typeof q.validation?.maxLength === "number" ? q.validation.maxLength : undefined}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "NUMBER":
      return (
        <input
          type="number"
          inputMode="decimal"
          className={cn(field, "max-w-[240px]")}
          aria-label={q.title}
          aria-invalid={invalid}
          placeholder="숫자를 입력해 주세요"
          value={value === undefined ? "" : String(value)}
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        />
      );
    case "SINGLE_CHOICE":
      return (
        <div role="radiogroup" aria-label={q.title} className="space-y-2">
          {q.options.map((o) => (
            <ChoiceRow key={o.id} multi={false} label={o.label} checked={value === o.id} onClick={() => onChange(o.id)} />
          ))}
        </div>
      );
    case "MULTI_CHOICE": {
      const picked = (value as string[] | undefined) ?? [];
      return (
        <div role="group" aria-label={q.title} className="space-y-2">
          {q.options.map((o) => {
            const on = picked.includes(o.id);
            return (
              <ChoiceRow
                key={o.id}
                multi
                label={o.label}
                checked={on}
                onClick={() => onChange(on ? picked.filter((x) => x !== o.id) : [...picked, o.id])}
              />
            );
          })}
        </div>
      );
    }
    case "DROPDOWN":
      return (
        <select
          className={cn(field, "max-w-[420px]")}
          aria-label={q.title}
          aria-invalid={invalid}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value || undefined)}
        >
          <option value="">선택</option>
          {q.options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      );
    case "DATE":
      return (
        <div className="relative max-w-[280px]">
          <input type="date" className={field} aria-label={q.title} aria-invalid={invalid} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />
          <CalendarDays className="pointer-events-none absolute top-3.5 right-4 size-5 bg-surface" />
        </div>
      );
    case "TIME":
      return (
        <div className="relative max-w-[280px]">
          <input type="time" className={field} aria-label={q.title} aria-invalid={invalid} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />
          <Clock className="pointer-events-none absolute top-3.5 right-4 size-5 bg-surface" />
        </div>
      );
    case "SCALE": {
      const min = Number(q.validation?.min ?? 1);
      const max = Number(q.validation?.max ?? 5);
      const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);
      return (
        <div>
          <div role="radiogroup" aria-label={q.title} className="flex gap-1">
            {nums.map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={value === n}
                onClick={() => onChange(n)}
                className={cn(
                  "h-14 flex-1 rounded-md border text-body",
                  value === n ? "border-brand-subtle bg-tint text-brand" : "border-border bg-surface hover:border-border-strong",
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-caption text-muted">
            <span>{String(q.validation?.minLabel ?? "")}</span>
            <span>{String(q.validation?.maxLabel ?? "")}</span>
          </div>
        </div>
      );
    }
    case "RANKING": {
      const order = (value as string[] | undefined) ?? q.options.map((o) => o.id);
      const move = (from: number, to: number) => {
        const next = [...order];
        next.splice(to, 0, next.splice(from, 1)[0]);
        onChange(next);
      };
      return (
        <div>
          <ol className="space-y-2">
            {order.map((id, i) => (
              <li key={id} className="flex h-14 items-center gap-3 rounded-md border border-border bg-surface px-4 text-body">
                <span className="w-5 text-body-small text-muted">{i + 1}</span>
                <span className="flex-1">{q.options.find((o) => o.id === id)?.label}</span>
                <button type="button" aria-label="위로" disabled={i === 0} onClick={() => move(i, i - 1)} className="rounded-md p-1 hover:bg-disabled disabled:text-disabled-text">
                  <ArrowUp className="size-5" />
                </button>
                <button type="button" aria-label="아래로" disabled={i === order.length - 1} onClick={() => move(i, i + 1)} className="rounded-md p-1 hover:bg-disabled disabled:text-disabled-text">
                  <ArrowDown className="size-5" />
                </button>
              </li>
            ))}
          </ol>
          {value === undefined && (
            <button type="button" onClick={() => onChange(order)} className="mt-3 text-body-small font-medium text-brand hover:text-brand-hover">
              지금 순서로 정하기
            </button>
          )}
        </div>
      );
    }
    case "GRID": {
      const picked = (value as Record<string, string> | undefined) ?? {};
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-body-small">
            <thead>
              <tr>
                <th />
                {q.options.map((c) => (
                  <th key={c.id} className="px-3 pb-2 text-center font-medium text-text-secondary">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {q.rows.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <th scope="row" className="py-3 pr-3 text-left font-normal">
                    {r.label}
                  </th>
                  {q.options.map((c) => (
                    <td key={c.id} className="text-center">
                      <input
                        type="radio"
                        name={`g-${q.id}-${r.id}`}
                        aria-label={`${r.label}: ${c.label}`}
                        checked={picked[r.id] === c.id}
                        onChange={() => onChange({ ...picked, [r.id]: c.id })}
                        className="size-5 accent-brand"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "FILE":
      return (
        <div className="flex h-12 max-w-[420px] items-center gap-2 rounded-md border border-dashed border-border-input px-4 text-body-small text-muted">
          <Upload className="size-5" />
          파일 업로드는 아직 지원하지 않아요
        </div>
      );
  }
}

export function QuestionField({ question: q, value, onChange, error, number }: Props) {
  return (
    <div id={`q-${q.id}`} className="scroll-mt-24 py-8">
      <h3 className="flex gap-3 text-body font-semibold">
        <span className="text-muted">{number}</span>
        <span>
          {q.title}
          {q.required && <span className="ml-1 text-error">*</span>}
        </span>
      </h3>
      {q.description && <p className="mt-1 pl-7 text-body-small text-text-secondary">{q.description}</p>}
      <div className="mt-4 pl-7">
        <Input q={q} value={value} onChange={onChange} error={error} />
        {error && (
          <p role="alert" className="mt-2 text-caption text-error">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
