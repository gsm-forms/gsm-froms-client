"use client";

import { X } from "lucide-react";
import type { Choice, ChoiceInput } from "@/lib/form-types";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { CommitInput } from "./commit-input";

type Props = {
  items: Choice[];
  /** 최소 개수. 이 아래로는 지울 수 없다 */
  min: number;
  addLabel: string;
  itemLabel: string;
  marker?: "circle" | "square" | "number";
  onChange: (items: ChoiceInput[]) => void;
  /** 선택지마다 "선택하면 ○○ 섹션으로" 고르는 칸 (피그마 E5). 단일 선택 질문에서만 */
  jump?: {
    options: { value: string; label: string }[];
    valueOf: (choiceId: string) => string;
    onChange: (choiceId: string, value: string) => void;
  };
};

const field =
  "h-12 min-w-0 flex-1 rounded-md border border-border-input bg-surface px-4 text-body hover:border-border-strong focus:border-brand";

function Marker({ kind, index }: { kind: Props["marker"]; index: number }) {
  if (kind === "number") return <span className="w-5 shrink-0 text-center text-body-small text-muted">{index + 1}</span>;
  return <span className={cn("size-5 shrink-0 border border-border-strong bg-surface", kind === "square" ? "rounded-sm" : "rounded-full")} aria-hidden />;
}

/**
 * 피그마 GSM/Question card 선택지 줄: 20px 표시 · 48px 입력칸 · 40px 삭제 버튼, 줄 간격 8.
 * 마지막 줄은 "선택지 추가" 자리 칸이고, 누르면 새 선택지를 붙인다.
 * 바뀔 때마다 전체 목록을 보낸다. 기존 항목은 id를 유지한다.
 */
export function OptionsEditor({ items, min, addLabel, itemLabel, marker = "circle", onChange, jump }: Props) {
  const asInput = (c: Choice): ChoiceInput => ({ id: c.id, label: c.label });

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item, i) => (
        <li key={item.id} className="flex items-center gap-3">
          <Marker kind={marker} index={i} />
          <CommitInput
            required
            value={item.label}
            maxLength={200}
            aria-label={`${itemLabel} ${i + 1}`}
            className={field}
            onCommit={(label) => onChange(items.map((c) => (c.id === item.id ? { id: c.id, label } : asInput(c))))}
          />
          {jump && (
            <>
              <span className="hidden w-11 shrink-0 text-caption text-muted sm:block">선택하면</span>
              <Select
                size="sm"
                className="w-[148px] shrink-0"
                aria-label={`${itemLabel} ${i + 1} 선택 시 이동`}
                value={jump.valueOf(item.id)}
                onValueChange={(v) => jump.onChange(item.id, v)}
                options={jump.options}
              />
            </>
          )}
          <button
            type="button"
            aria-label={`${itemLabel} ${i + 1} 삭제`}
            disabled={items.length <= min}
            onClick={() => onChange(items.filter((c) => c.id !== item.id).map(asInput))}
            className="grid size-10 shrink-0 place-items-center rounded-md text-text hover:bg-disabled disabled:invisible"
          >
            <X className="size-5" />
          </button>
        </li>
      ))}
      <li className="flex items-center gap-3">
        <Marker kind={marker} index={items.length} />
        <button
          type="button"
          onClick={() => onChange([...items.map(asInput), { label: `${itemLabel} ${items.length + 1}` }])}
          className={cn(field, "text-left text-placeholder")}
        >
          {addLabel}
        </button>
        {jump && <span className="hidden w-[204px] shrink-0 sm:block" aria-hidden />}
        <span className="size-10 shrink-0" aria-hidden />
      </li>
    </ul>
  );
}
