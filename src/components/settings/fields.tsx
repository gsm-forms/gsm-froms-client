import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SettingsSection({
  title,
  description,
  hidden,
  children,
}: {
  title: string;
  description?: string;
  hidden?: boolean;
  children: ReactNode;
}) {
  return (
    <section hidden={hidden} className="rounded-lg border border-border bg-surface p-8">
      <h2 className="text-h3 font-semibold">{title}</h2>
      {description && <p className="mt-1 text-body-small text-text-secondary">{description}</p>}
      <div className="mt-6 space-y-3">{children}</div>
    </section>
  );
}

type RadioCardProps = {
  name: string;
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
  children?: ReactNode;
};

/** 설명이 붙은 라디오 선택지. 선택되면 아래에 children(세부 입력)을 보여준다 */
export function RadioCard({ name, label, description, checked, disabled, onSelect, children }: RadioCardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border p-4",
        checked ? "border-brand bg-tint" : "border-border bg-surface",
        disabled && "opacity-50",
      )}
    >
      <label className={cn("flex items-start gap-3", disabled ? "cursor-not-allowed" : "cursor-pointer")}>
        <input
          type="radio"
          name={name}
          checked={checked}
          disabled={disabled}
          onChange={onSelect}
          className="mt-1 size-4 accent-brand"
        />
        <span>
          <span className="block text-body-small font-semibold">{label}</span>
          {description && <span className="block text-caption text-text-secondary">{description}</span>}
        </span>
      </label>
      {checked && children && <div className="mt-4 pl-7">{children}</div>}
    </div>
  );
}

export function Notice({ tone, children }: { tone: "error" | "success" | "warning"; children: ReactNode }) {
  return (
    <div
      role="status"
      className={cn(
        "rounded-md px-4 py-3 text-body-small",
        tone === "error" && "bg-error-bg text-error",
        tone === "success" && "bg-success-bg text-success",
        tone === "warning" && "bg-warning-bg text-warning",
      )}
    >
      {children}
    </div>
  );
}
