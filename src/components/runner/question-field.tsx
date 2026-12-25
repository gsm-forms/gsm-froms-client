"use client";

/* eslint-disable react-hooks/refs -- dnd-kit의 useSortable이 돌려주는 attributes·listeners를 ref 접근으로 잘못 잡는다 (정상 사용법) */

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { DateField, TimeField } from "@/components/ui/date-time-field";
import { Select } from "@/components/ui/select";
import type { AnswerValue } from "@/lib/answers";
import { seatHint, type OptionSeat, type SeatTone } from "@/lib/capacity";
import { canShuffle, type Question } from "@/lib/form-types";
import { FileField } from "./file-field";
import { cn } from "@/lib/utils";

type Props = {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue | undefined) => void;
  error?: string;
  /** 질문 번호 (섹션 안에서 보이는 순서) */
  number: number;
  /** 선택지별 정원 현황 (optionId로 찾는다). 정원이 없는 폼이면 비어 있다 */
  seats?: Record<string, OptionSeat>;
  /** 파일 질문을 올릴 폼. 없으면(미리보기) 올릴 수 없다 */
  formId?: number;
};

const TONE: Record<SeatTone, string> = { muted: "text-muted", warning: "text-warning", brand: "text-brand font-medium" };

const field =
  "h-12 w-full rounded-md border border-border-input bg-surface px-4 text-body text-text placeholder:text-placeholder hover:border-border-strong focus-visible:border-brand aria-[invalid=true]:border-error";

function ChoiceRow({ checked, multi, label, onClick, seat }: { checked: boolean; multi: boolean; label: string; onClick: () => void; seat?: OptionSeat }) {
  const hint = seatHint(seat);
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={checked}
      onClick={onClick}
      className={cn(
        "flex h-14 w-full items-center gap-3 rounded-lg border px-5 text-left text-body",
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
      <span className="min-w-0 flex-1">{label}</span>
      {hint && <span className={cn("shrink-0 text-caption", TONE[hint.tone])}>{hint.text}</span>}
    </button>
  );
}

/** 피그마 R18 순위: 번호 배지, 제목, 오른쪽 끌기 손잡이. 키보드는 손잡이에 포커스한 뒤 스페이스와 방향키 */
function RankRow({ id, rank, label }: { id: string; rank: number; label: string }) {
  const sortable = useSortable({ id });
  return (
    <li
      ref={sortable.setNodeRef}
      style={{ transform: CSS.Transform.toString(sortable.transform), transition: sortable.transition }}
      className={cn(
        "flex h-14 items-center gap-3 rounded-lg border border-border bg-surface pr-4 pl-4 text-body",
        sortable.isDragging && "relative z-10 border-border-strong shadow-hover",
      )}
    >
      <span className="grid size-6 shrink-0 place-items-center rounded-md bg-neutral-bg text-caption font-medium">{rank}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <button
        type="button"
        aria-label={`${label} 순서 바꾸기`}
        className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-md text-text hover:bg-disabled active:cursor-grabbing"
        {...sortable.attributes}
        {...sortable.listeners}
      >
        <Menu className="size-5" />
      </button>
    </li>
  );
}

function RankingInput({ q, value, onChange }: { q: Question; value: AnswerValue | undefined; onChange: Props["onChange"] }) {
  const order = (value as string[] | undefined) ?? q.options.map((o) => o.id);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  // 처음 보이는 순서도 답이다 (피그마도 1, 2, 3이 채워진 채로 시작한다)
  useEffect(() => {
    if (value === undefined && order.length) onChange(order);
  }, [value, order, onChange]);
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    onChange(arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id))));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={order} strategy={verticalListSortingStrategy}>
        <ol aria-label={q.title} className="space-y-2">
          {order.map((id, i) => (
            <RankRow key={id} id={id} rank={i + 1} label={q.options.find((o) => o.id === id)?.label ?? id} />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

function Input({ q, value, onChange, error, seats, formId }: Omit<Props, "number" | "question"> & { q: Question }) {
  const invalid = error ? true : undefined;
  switch (q.type) {
    case "SHORT_TEXT":
      return (
        <input
          className={field}
          aria-label={q.title}
          aria-invalid={invalid}
          placeholder="답변을 입력해 주세요"
          maxLength={typeof q.validation?.maxLength === "number" ? q.validation.maxLength : undefined}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "LONG_TEXT": {
      const max = typeof q.validation?.maxLength === "number" ? q.validation.maxLength : undefined;
      const text = (value as string) ?? "";
      return (
        <>
          <textarea
            className={cn(field, "h-28 resize-y py-3")}
            aria-label={q.title}
            aria-invalid={invalid}
            placeholder="답변을 입력해 주세요"
            maxLength={max}
            value={text}
            onChange={(e) => onChange(e.target.value)}
          />
          {max !== undefined && (
            <p className="mt-2 text-caption text-text-secondary">
              {text.length} / {max}
            </p>
          )}
        </>
      );
    }
    case "NUMBER":
      return (
        <input
          type="number"
          inputMode="decimal"
          className={field}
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
            <ChoiceRow key={o.id} multi={false} label={o.label} seat={seats?.[o.id]} checked={value === o.id} onClick={() => onChange(o.id)} />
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
                seat={seats?.[o.id]}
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
        <Select
          aria-label={q.title}
          invalid={invalid}
          placeholder="선택해 주세요"
          value={(value as string) ?? ""}
          onValueChange={(v) => onChange(v)}
          options={q.options.map((o) => {
            const hint = seatHint(seats?.[o.id]);
            return { value: o.id, label: hint ? `${o.label} (${hint.text})` : o.label };
          })}
        />
      );
    case "DATE":
      return (
        <DateField
          className="max-w-[320px]"
          aria-label={q.title}
          invalid={invalid}
          value={(value as string) ?? ""}
          onChange={(v) => onChange(v || undefined)}
        />
      );
    case "TIME":
      return (
        <TimeField
          className="max-w-[320px]"
          aria-label={q.title}
          invalid={invalid}
          value={(value as string) ?? ""}
          onChange={(v) => onChange(v || undefined)}
        />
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
    case "RANKING":
      return <RankingInput q={q} value={value} onChange={onChange} />;
    case "GRID": {
      const picked = (value as Record<string, string> | undefined) ?? {};
      return (
        <>
        {/* 휴대폰: 행마다 카드로 나누고 열은 누르기 쉬운 칩으로 보여 준다 */}
        <div className="flex flex-col gap-3 sm:hidden">
          {q.rows.map((r) => (
            <fieldset key={r.id} className="flex flex-col gap-2 rounded-xl border border-border p-3">
              <legend className="sr-only">{r.label}</legend>
              <p aria-hidden className="text-body-small font-medium">{r.label}</p>
              <div className="flex flex-wrap gap-2">
                {q.options.map((c) => (
                  <label
                    key={c.id}
                    className="flex min-h-10 cursor-pointer items-center rounded-lg border border-border px-3 text-body-small has-checked:border-brand has-checked:bg-tint has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-brand"
                  >
                    <input
                      type="radio"
                      name={`gm-${q.id}-${r.id}`}
                      checked={picked[r.id] === c.id}
                      onChange={() => onChange({ ...picked, [r.id]: c.id })}
                      className="sr-only"
                    />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="overflow-x-auto max-sm:hidden">
          <table className="w-full min-w-[420px] border-collapse">
            <thead>
              <tr>
                <th className="w-auto" />
                {q.options.map((c) => (
                  <th key={c.id} className="w-24 pb-3 text-center text-caption font-normal text-text-secondary">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {q.rows.map((r) => (
                <tr key={r.id} className="h-12 border-t border-border">
                  <th scope="row" className="pl-4 text-left text-body-small font-normal">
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
                        className="size-5 cursor-pointer appearance-none rounded-full border-2 border-border-strong align-middle checked:border-brand checked:bg-[radial-gradient(circle,var(--color-brand)_4px,transparent_4.5px)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      );
    }
    case "FILE":
      return <FileField question={q} value={value as string[] | undefined} onChange={onChange} formId={formId} />;
  }
}

/** 선택지 순서 섞기: 응답자가 화면을 여는 동안은 같은 순서를 유지한다 */
function useShuffled(q: Question): Question {
  const [order] = useState(() => {
    const ids = q.options.map((o) => o.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids;
  });
  if (!q.shuffleOptions || !canShuffle(q.type)) return q;
  const byId = new Map(q.options.map((o) => [o.id, o]));
  const shuffled = order.map((id) => byId.get(id)).filter((o): o is NonNullable<typeof o> => !!o);
  // 섞은 뒤에 선택지가 늘었으면 뒤에 붙인다
  const rest = q.options.filter((o) => !order.includes(o.id));
  return { ...q, options: [...shuffled, ...rest] };
}

export function QuestionField({ question, value, onChange, error, number, seats, formId }: Props) {
  const q = useShuffled(question);
  return (
    <div id={`q-${q.id}`} className="scroll-mt-24 py-8">
      <h3 className="flex gap-3 text-h3">
        <span className="text-text-secondary">{number}</span>
        <span>
          {q.title}
          {q.required && <span className="ml-1 text-error">*</span>}
        </span>
      </h3>
      {q.description && <p className="mt-1 pl-6 text-body-small text-text-secondary max-sm:pl-0">{q.description}</p>}
      <div className="mt-4 pl-6 max-sm:pl-0">
        <Input q={q} value={value} onChange={onChange} error={error} seats={seats} formId={formId} />
        {error && (
          <p role="alert" className="mt-2 text-caption text-error">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
