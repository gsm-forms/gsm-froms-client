"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// 피그마 GSM/Type select · GSM/Select: 칸은 높이 40(sm) / 48(md), 모서리 8, 오른쪽 20px 화살표.
// 메뉴는 칸 아래 4px에 붙고 흰 바탕·모서리 12·popover 그림자, 항목은 높이 36.
// 고른 항목은 연보라 바탕에 굵은 글자와 체크.

export type SelectOption = { value: string; label: ReactNode; disabled?: boolean };
export type SelectGroup = { label?: string; options: SelectOption[] };

type Props = {
  value: string;
  onValueChange: (value: string) => void;
  /** 묶음 없이 늘어놓을 항목. groups와 같이 쓰지 않는다 */
  options?: SelectOption[];
  /** 제목과 구분선으로 나눈 묶음 */
  groups?: SelectGroup[];
  placeholder?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  contentClassName?: string;
  "aria-label"?: string;
  id?: string;
};

export function Select({
  value,
  onValueChange,
  options,
  groups,
  placeholder = "선택해 주세요",
  size = "md",
  disabled,
  invalid,
  className,
  contentClassName,
  id,
  "aria-label": ariaLabel,
}: Props) {
  const list = groups ?? [{ options: options ?? [] }];
  return (
    // Radix Select는 빈 문자열 값을 쓸 수 없어서, 고른 게 없으면 undefined로 넘겨 placeholder를 띄운다
    <SelectPrimitive.Root value={value === "" ? undefined : value} onValueChange={onValueChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        className={cn(
          "group flex w-full min-w-0 items-center justify-between gap-2 rounded-md border border-border-input bg-surface text-left text-text outline-none hover:border-border-strong focus-visible:border-brand disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-text aria-[invalid=true]:border-error data-[placeholder]:text-placeholder",
          size === "sm" ? "h-10 px-3 text-[14px] leading-5 font-medium" : "h-12 px-4 text-body",
          className,
        )}
      >
        <span className="min-w-0 truncate">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <ChevronDown className="size-5 shrink-0 text-text group-data-[state=open]:hidden" aria-hidden />
        <ChevronUp className="hidden size-5 shrink-0 text-text group-data-[state=open]:block" aria-hidden />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          align="start"
          className={cn(
            "z-50 max-h-[min(var(--radix-select-content-available-height),480px)] min-w-[max(var(--radix-select-trigger-width),240px)] overflow-hidden rounded-lg bg-surface shadow-popover",
            contentClassName,
          )}
        >
          <SelectPrimitive.Viewport className="p-2">
            {list.map((g, gi) => (
              <SelectPrimitive.Group key={gi}>
                {gi > 0 && <SelectPrimitive.Separator className="my-1 h-px bg-border" />}
                {g.label && <SelectPrimitive.Label className="pt-1.5 pb-0.5 pl-4 text-caption text-muted">{g.label}</SelectPrimitive.Label>}
                {g.options.map((o) => (
                  <SelectPrimitive.Item
                    key={o.value}
                    value={o.value}
                    disabled={o.disabled}
                    className="flex h-9 cursor-pointer items-center justify-between gap-3 rounded-md px-4 text-body-small text-text outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:text-disabled-text data-[highlighted]:bg-disabled data-[state=checked]:bg-tint data-[state=checked]:font-semibold"
                  >
                    <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                    <SelectPrimitive.ItemIndicator>
                      <Check className="size-4" aria-hidden />
                    </SelectPrimitive.ItemIndicator>
                  </SelectPrimitive.Item>
                ))}
              </SelectPrimitive.Group>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

