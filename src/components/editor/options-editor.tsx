"use client";

import { Plus, X } from "lucide-react";
import type { Choice, ChoiceInput } from "@/lib/form-types";
import { CommitInput } from "./commit-input";

type Props = {
  items: Choice[];
  /** 최소 개수. 이 아래로는 지울 수 없다 */
  min: number;
  addLabel: string;
  itemLabel: string;
  marker?: "circle" | "square" | "number";
  onChange: (items: ChoiceInput[]) => void;
};

/** 선택지(또는 GRID의 행·열) 편집. 바뀔 때마다 전체 목록을 보낸다. 기존 항목은 id를 유지한다 */
export function OptionsEditor({ items, min, addLabel, itemLabel, marker = "circle", onChange }: Props) {
  const send = (next: ChoiceInput[]) => onChange(next);
  const asInput = (c: Choice): ChoiceInput => ({ id: c.id, label: c.label });

  return (
    <ul className="space-y-3">
      {items.map((item, i) => (
        <li key={item.id} className="flex items-center gap-3">
          <span
            className={
              marker === "number"
                ? "w-5 text-center text-body-small text-muted"
                : `size-5 shrink-0 border border-border-strong ${marker === "circle" ? "rounded-full" : "rounded-sm"}`
            }
          >
            {marker === "number" ? i + 1 : null}
          </span>
          <CommitInput
            required
            value={item.label}
            maxLength={200}
            aria-label={`${itemLabel} ${i + 1}`}
            className="h-12 rounded-md border border-border-input bg-surface px-4 text-body hover:border-border-strong focus:border-brand"
            onCommit={(label) =>
              send(items.map((c) => (c.id === item.id ? { id: c.id, label } : asInput(c))))
            }
          />
          <button
            type="button"
            aria-label={`${itemLabel} 삭제`}
            disabled={items.length <= min}
            onClick={() => send(items.filter((c) => c.id !== item.id).map(asInput))}
            className="rounded-md p-1 text-text hover:bg-disabled disabled:text-disabled-text disabled:hover:bg-transparent"
          >
            <X className="size-5" />
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={() => send([...items.map(asInput), { label: `${itemLabel} ${items.length + 1}` }])}
          className="flex h-10 items-center gap-2 rounded-md px-2 text-body-small font-medium text-text-secondary hover:bg-disabled"
        >
          <Plus className="size-4" />
          {addLabel}
        </button>
      </li>
    </ul>
  );
}
