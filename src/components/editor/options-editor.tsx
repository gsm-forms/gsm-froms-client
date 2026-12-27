"use client";

import { X } from "lucide-react";
import type { Choice, ChoiceInput } from "@/lib/form-types";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { OptionSeat } from "@/lib/capacity";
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
  /** 선택지마다 정원 칸. 실명 폼의 선택형 질문에서만 (서버 규칙) */
  capacity?: {
    seats: Record<string, OptionSeat> | undefined;
    waitlist: boolean;
    onWaitlistChange: (waitlist: boolean) => void;
    onCommit: (choiceId: string, value: string) => void;
    /** 저장이 거절되면 올려서 입력칸을 서버 값으로 되돌린다 */
    resetKey: number;
  };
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
export function OptionsEditor({ items, min, addLabel, itemLabel, marker = "circle", onChange, jump, capacity }: Props) {
  const asInput = (c: Choice): ChoiceInput => ({ id: c.id, label: c.label });

  return (
    <>
    <ul className="flex flex-col gap-2">
      {items.map((item, i) => (
        <li key={item.id} className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
          <Marker kind={marker} index={i} />
          <CommitInput
            required
            value={item.label}
            maxLength={200}
            aria-label={`${itemLabel} ${i + 1}`}
            className={cn(field, "min-w-[140px]")}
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
          {capacity && (
            <CommitInput
              key={`${item.id}-${capacity.seats?.[item.id]?.capacity ?? ""}-${capacity.resetKey}`}
              inputMode="numeric"
              maxLength={6}
              aria-label={`${itemLabel} ${i + 1} 정원 (명)`}
              placeholder="정원"
              title={`이 선택지를 고를 수 있는 인원. ${capacity.waitlist ? "넘치면 대기해요" : "차면 더 고를 수 없어요"}`}
              value={String(capacity.seats?.[item.id]?.capacity ?? "")}
              onCommit={(v) => capacity.onCommit(item.id, v)}
              className="h-12 w-[84px] shrink-0 rounded-md border border-border-input bg-surface px-3 text-center text-body hover:border-border-strong focus:border-brand"
            />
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
        {capacity && <span className="hidden w-[84px] shrink-0 sm:block" aria-hidden />}
        <span className="size-10 shrink-0" aria-hidden />
      </li>
    </ul>
    {capacity && (
      <div className="mt-3 space-y-1 text-caption text-muted">
        {items.flatMap((item) => {
          const seat = capacity.seats?.[item.id];
          return seat ? [<p key={item.id}>{`${item.label}: 확정 ${seat.taken} / ${seat.capacity}명${seat.waiting > 0 ? ` · 대기 ${seat.waiting}명` : ""}`}</p>] : [];
        })}
        <label className="flex w-fit items-center gap-2 py-1 text-body-small text-text">
          <Switch checked={capacity.waitlist} onCheckedChange={capacity.onWaitlistChange} />
          정원이 차면 대기 받기
        </label>
        <p>정원은 먼저 고른 순서로 확정되고, {capacity.waitlist ? "넘치면 대기해요" : "차면 더 고를 수 없어요"}. 한 번 정하면 없앨 수 없고 확정된 인원보다 줄일 수 없어요.</p>
      </div>
    )}
    </>
  );
}
