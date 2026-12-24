"use client";

import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useState, type ReactNode } from "react";
import { DayPicker } from "react-day-picker";
import { ko } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// 피그마 GSM/Field Kind=Date·Time: 높이 48, 테두리 borderInput, 오른쪽 20px 달력/시계 아이콘.
// 브라우저 기본 달력은 모양을 바꿀 수 없어서, 누르면 디자인 토큰으로 꾸민 달력(react-day-picker)을 띄운다.
// 값은 기존 <input>과 같은 문자열을 주고받는다: 날짜 "2026-12-11", 시간 "18:00", 날짜+시간 "2026-12-11T18:00".

const pad = (n: number) => String(n).padStart(2, "0");
const toDateString = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : undefined;
};
const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];
const formatDay = (d: Date, withYear: boolean) =>
  `${withYear ? `${d.getFullYear()}년 ` : ""}${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY[d.getDay()]})`;

const HOURS = Array.from({ length: 24 }, (_, h) => ({ value: pad(h), label: `${pad(h)}시` }));
const minuteOptions = (current?: string) => {
  const list = Array.from({ length: 12 }, (_, i) => pad(i * 5));
  if (current && !list.includes(current)) list.push(current);
  return list.sort().map((m) => ({ value: m, label: `${m}분` }));
};

type FieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
};

function Field({
  text,
  icon,
  placeholder,
  id,
  invalid,
  disabled,
  className,
  ariaLabel,
  open,
  onOpenChange,
  children,
}: {
  text: string;
  icon: ReactNode;
  placeholder: string;
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        className={cn(
          "flex h-12 w-full min-w-0 items-center gap-2 rounded-md border border-border-input bg-surface px-4 text-left text-body outline-none hover:border-border-strong focus-visible:border-brand disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-text aria-[invalid=true]:border-error data-[state=open]:border-brand",
          className,
        )}
      >
        <span className={cn("min-w-0 flex-1 truncate", !text && "text-placeholder")}>{text || placeholder}</span>
        {icon}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          collisionPadding={16}
          className="z-50 rounded-lg bg-surface p-4 shadow-popover outline-none"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

type Range = { from?: Date; to?: Date };

function Calendar({ selected, onSelect, range }: { selected?: Date; onSelect: (d: Date | undefined) => void; range?: Range }) {
  // 시작과 마감이 둘 다 있고 서로 다른 날일 때만 기간 띠를 그린다
  const band = range?.from && range?.to && range.from < range.to ? { from: range.from, to: range.to } : undefined;
  return (
    <DayPicker
      mode="single"
      locale={ko}
      selected={selected}
      onSelect={onSelect}
      defaultMonth={selected}
      showOutsideDays
      modifiers={
        band
          ? { rangeStart: band.from, rangeEnd: band.to, rangeMiddle: { after: band.from, before: band.to } }
          : undefined
      }
      modifiersClassNames={{
        rangeStart: "bg-linear-to-r from-transparent from-50% to-tint to-50% [&>button]:bg-brand [&>button]:!text-white [&>button]:font-semibold",
        rangeEnd: "bg-linear-to-l from-transparent from-50% to-tint to-50% [&>button]:bg-brand [&>button]:!text-white [&>button]:font-semibold",
        rangeMiddle: "bg-tint first:rounded-l-md last:rounded-r-md [&>button]:text-brand [&>button]:hover:bg-accent",
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />,
      }}
      classNames={{
        root: "text-body-small text-text",
        months: "relative",
        month: "flex flex-col gap-2",
        month_caption: "flex h-10 items-center pl-2",
        caption_label: "text-label",
        nav: "absolute top-0 right-0 z-10 flex gap-1",
        button_previous: "grid size-10 place-items-center rounded-md hover:bg-disabled disabled:opacity-40",
        button_next: "grid size-10 place-items-center rounded-md hover:bg-disabled disabled:opacity-40",
        month_grid: "border-collapse",
        weekdays: "",
        weekday: "size-10 text-caption text-muted",
        week: "",
        day: "p-0 text-center",
        day_button:
          "grid size-10 cursor-pointer place-items-center rounded-md text-body-small hover:bg-disabled focus-visible:outline-2 focus-visible:outline-brand",
        today: "font-semibold text-brand",
        selected: "font-semibold [&>button]:bg-brand [&>button]:!text-white [&>button]:hover:bg-brand-hover",
        outside: "text-disabled-text",
        disabled: "text-disabled-text [&>button]:cursor-not-allowed [&>button]:hover:bg-transparent",
      }}
    />
  );
}

function TimeSelects({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [h, m] = value ? value.split(":") : ["", ""];
  return (
    <div className="flex items-center gap-2">
      <Select size="sm" className="w-24" aria-label="시" placeholder="시" value={h} onValueChange={(x) => onChange(`${x}:${m || "00"}`)} options={HOURS} />
      <Select size="sm" className="w-24" aria-label="분" placeholder="분" value={m} onValueChange={(x) => onChange(`${h || "09"}:${x}`)} options={minuteOptions(m)} />
    </div>
  );
}

function Footer({ onClear, onDone }: { onClear: () => void; onDone: () => void }) {
  return (
    <div className="mt-3 flex justify-between border-t border-border pt-3">
      <Button variant="ghost" size="sm" onClick={onClear}>
        지우기
      </Button>
      <Button size="sm" onClick={onDone}>
        확인
      </Button>
    </div>
  );
}

/** 날짜와 시간. 값은 "2026-12-11T18:00" (내 시간대) */
export function DateTimeField({
  value,
  onChange,
  placeholder = "날짜와 시간을 골라 주세요",
  defaultTime = "18:00",
  rangeFrom = "",
  rangeTo = "",
  ...rest
}: FieldProps & { defaultTime?: string; rangeFrom?: string; rangeTo?: string }) {
  const [open, setOpen] = useState(false);
  const range: Range = { from: parseDate(rangeFrom.split("T")[0]), to: parseDate(rangeTo.split("T")[0]) };
  const hasBand = !!range.from && !!range.to && range.from < range.to;
  const days = hasBand ? Math.round((range.to!.getTime() - range.from!.getTime()) / 86400000) : 0;
  const [date, time] = value ? value.split("T") : ["", ""];
  const day = parseDate(date);
  const text = day ? `${formatDay(day, day.getFullYear() !== new Date().getFullYear())} ${time}` : "";
  return (
    <Field
      {...rest}
      ariaLabel={rest["aria-label"]}
      text={text}
      placeholder={placeholder}
      open={open}
      onOpenChange={setOpen}
      icon={<CalendarDays className="size-5 shrink-0 text-text" aria-hidden />}
    >
      <Calendar selected={day} range={range} onSelect={(d) => d && onChange(`${toDateString(d)}T${time || defaultTime}`)} />
      {hasBand && (
        <p className="mt-2 rounded-md bg-tint px-3 py-2 text-caption text-brand">
          {formatDay(range.from!, false)} ~ {formatDay(range.to!, false)} · {days}일 동안 받아요
        </p>
      )}
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
        <span className="text-label">시간</span>
        <TimeSelects value={time} onChange={(t) => onChange(`${date || toDateString(new Date())}T${t}`)} />
      </div>
      <Footer
        onClear={() => {
          onChange("");
          setOpen(false);
        }}
        onDone={() => setOpen(false)}
      />
    </Field>
  );
}

/** 날짜만. 값은 "2026-12-11" */
export function DateField({ value, onChange, placeholder = "날짜를 골라 주세요", ...rest }: FieldProps) {
  const [open, setOpen] = useState(false);
  const day = parseDate(value);
  return (
    <Field
      {...rest}
      ariaLabel={rest["aria-label"]}
      text={day ? formatDay(day, true) : ""}
      placeholder={placeholder}
      open={open}
      onOpenChange={setOpen}
      icon={<CalendarDays className="size-5 shrink-0 text-text" aria-hidden />}
    >
      <Calendar
        selected={day}
        onSelect={(d) => {
          onChange(d ? toDateString(d) : "");
          setOpen(false);
        }}
      />
    </Field>
  );
}

/** 시간만. 값은 "18:00" */
export function TimeField({ value, onChange, placeholder = "시간을 골라 주세요", ...rest }: FieldProps) {
  const [open, setOpen] = useState(false);
  return (
    <Field
      {...rest}
      ariaLabel={rest["aria-label"]}
      text={value}
      placeholder={placeholder}
      open={open}
      onOpenChange={setOpen}
      icon={<Clock className="size-5 shrink-0 text-text" aria-hidden />}
    >
      <TimeSelects value={value} onChange={onChange} />
      <Footer
        onClear={() => {
          onChange("");
          setOpen(false);
        }}
        onDone={() => setOpen(false)}
      />
    </Field>
  );
}
