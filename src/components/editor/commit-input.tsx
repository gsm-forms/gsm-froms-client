"use client";

import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<"input">, "value" | "onChange" | "onBlur"> & {
  value: string;
  /** 포커스를 벗어났을 때, 값이 바뀌었으면 호출한다 */
  onCommit: (value: string) => void;
  /** true면 빈 값은 저장하지 않고 원래 값으로 되돌린다 */
  required?: boolean;
  multiline?: boolean;
};

/** 입력 중에는 화면에서만 바꾸고, 포커스를 벗어날 때 한 번 저장하는 입력창 */
export function CommitInput({ value, onCommit, required, multiline, className, ...props }: Props) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  // 서버 값이 바뀌면(다시 불러오기 등) 입력값도 맞춘다
  if (value !== seen) {
    setSeen(value);
    setDraft(value);
  }

  const commit = () => {
    const next = draft.trim();
    if (required && !next) return setDraft(value);
    if (next !== value) onCommit(next);
    setDraft(next);
  };

  const common = {
    value: draft,
    onChange: (e: { target: { value: string } }) => setDraft(e.target.value),
    onBlur: commit,
    className: cn("w-full bg-transparent outline-none placeholder:text-placeholder disabled:text-text", className),
  };

  if (multiline) {
    return (
      <textarea
        rows={1}
        {...common}
        {...(props as ComponentProps<"textarea">)}
        className={cn(common.className, "resize-none")}
      />
    );
  }
  return (
    <input
      {...common}
      {...props}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        props.onKeyDown?.(e);
      }}
    />
  );
}
