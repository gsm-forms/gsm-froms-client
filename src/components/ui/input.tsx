import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({
  className,
  invalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(
        "h-12 w-full rounded-md border border-border-input bg-surface px-4 text-body text-text placeholder:text-placeholder hover:border-border-strong focus-visible:border-brand disabled:bg-disabled disabled:text-disabled-text aria-[invalid=true]:border-error",
        className,
      )}
      {...props}
    />
  );
}
