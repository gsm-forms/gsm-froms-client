import type { ReactNode } from "react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

/** 피그마 설정 카드: 흰 바탕, 모서리 16, 안쪽 40 × 32, 제목은 h3 */
export function SettingsSection({
  id,
  title,
  badge,
  description,
  hidden,
  className,
  children,
}: {
  id?: string;
  title: string;
  badge?: ReactNode;
  description?: string;
  hidden?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      hidden={hidden}
      className={cn("flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-border bg-surface px-5 sm:px-10 py-8", className)}
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <h2 className="text-h3">{title}</h2>
          {badge}
        </div>
        {description && <p className="text-body-small text-text-secondary">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** 카드 안의 묶음(예: 응답 기간, 제출 후). 앞 묶음과 1px 선으로 나눈다 */
export function SettingsGroup({
  title,
  description,
  first,
  children,
}: {
  title: string;
  description?: string;
  /** 카드 제목 바로 아래 첫 묶음은 선 없이 붙는다 (피그마 S1) */
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-3", !first && "border-t border-border pt-4")}>
      <div>
        <h3 className="text-label">{title}</h3>
        {description && <p className="mt-0.5 text-body-small text-text-secondary">{description}</p>}
      </div>
      {children}
    </div>
  );
}

/** 왼쪽 글, 오른쪽 버튼이 있는 줄(예: 응답 대상 · 대상 바꾸기). 위에 1px 선 */
export function SettingsRow({ label, description, children }: { label: string; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-6 border-t border-border py-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-[14px]">
        <p className="leading-5 font-medium">{label}</p>
        {description && <div className="leading-[22px] text-text-secondary">{description}</div>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  );
}

/** 피그마 GSM/Badge (Dot 스타일): 화면에는 점 없이 글자만 보인다 */
export function StatusDot({ label }: { label: string }) {
  return <span className="flex h-7 items-center text-badge text-neutral">{label}</span>;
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

/** 피그마 라디오: 20px 원, 글자 14. 설명은 원 오른쪽 칸에 맞춰 들여 쓰고, 선택되면 아래에 children(세부 입력)을 보여 준다 */
export function RadioCard({ name, label, description, checked, disabled, onSelect, children }: RadioCardProps) {
  return (
    <div className={cn(disabled && "opacity-50")}>
      <label className={cn("flex min-h-10 items-center gap-3", disabled ? "cursor-not-allowed" : "cursor-pointer")}>
        <input
          type="radio"
          name={name}
          checked={checked}
          disabled={disabled}
          onChange={onSelect}
          className="size-5 shrink-0 accent-brand"
        />
        <span className="text-body-small text-text">{label}</span>
      </label>
      {description && <p className="pb-3 pl-8 text-body-small text-text-secondary">{description}</p>}
      {checked && children && <div className="mt-3 pl-8">{children}</div>}
    </div>
  );
}

/** 피그마 GSM/Toggle: 스위치 40×24와 글자 14. 도움말은 52px 들여 쓴다 */
export function ToggleRow({
  label,
  helper,
  checked,
  disabled,
  onCheckedChange,
}: {
  label: string;
  helper?: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (v: boolean) => void;
}) {
  return (
    <div>
      <label className="flex h-10 w-fit cursor-pointer items-center gap-3">
        <Switch checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
        <span className="text-body-small">{label}</span>
      </label>
      {helper && <p className="-mt-0.5 pl-[52px] text-body-small text-text-secondary">{helper}</p>}
    </div>
  );
}
