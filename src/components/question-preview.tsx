import { CalendarDays, ChevronDown, Clock, GripVertical, Upload } from "lucide-react";
import type { Question } from "@/lib/form-types";
import { cn } from "@/lib/utils";

const box = "h-12 w-full rounded-md border border-border-input bg-surface px-4 text-body flex items-center text-placeholder";

/** 응답자에게 보일 모습을 흉내 낸 미리보기. 조작은 되지 않는다 */
export function QuestionPreview({ question: q, disabled }: { question: Question; disabled?: boolean }) {
  /** 편집 중인 질문의 입력칸은 누를 수 없는 모습으로 보여 준다 */
  const field = cn(box, disabled && "border-border bg-disabled text-disabled-text");
  switch (q.type) {
    case "SHORT_TEXT":
      return <div className={cn(field, "max-w-[360px]")}>답변을 입력해 주세요</div>;
    case "LONG_TEXT":
      return <div className={cn(field, "h-[120px] items-start py-3")}>답변을 입력해 주세요</div>;
    case "NUMBER":
      return <div className={cn(field, "max-w-[200px]")}>숫자를 입력해 주세요</div>;
    case "SINGLE_CHOICE":
    case "MULTI_CHOICE":
      return (
        <ul className="space-y-3">
          {q.options.map((o) => (
            <li key={o.id} className="flex items-center gap-3 text-body">
              <span
                className={cn(
                  "size-5 shrink-0 border border-border-strong",
                  q.type === "SINGLE_CHOICE" ? "rounded-full" : "rounded-sm",
                )}
              />
              {o.label}
            </li>
          ))}
        </ul>
      );
    case "DROPDOWN":
      return (
        <div className={cn(field, "max-w-[320px] justify-between")}>
          선택
          <ChevronDown className="size-5 text-text" />
        </div>
      );
    case "DATE":
      return (
        <div className={cn(field, "max-w-[320px] justify-between")}>
          날짜 선택
          <CalendarDays className="size-5 text-text" />
        </div>
      );
    case "TIME":
      return (
        <div className={cn(field, "max-w-[320px] justify-between")}>
          시간 선택
          <Clock className="size-5 text-text" />
        </div>
      );
    case "SCALE": {
      const min = Number(q.validation?.min ?? 1);
      const max = Number(q.validation?.max ?? 5);
      const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);
      return (
        <div>
          <div className="flex gap-2">
            {nums.map((n) => (
              <div key={n} className={cn(box, "h-[52px] flex-1 justify-center px-0 font-medium text-text")}>
                {n}
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-caption text-text-secondary">
            <span>{String(q.validation?.minLabel ?? "")}</span>
            <span>{String(q.validation?.maxLabel ?? "")}</span>
          </div>
        </div>
      );
    }
    case "RANKING":
      return (
        <ol className="space-y-2">
          {q.options.map((o, i) => (
            <li key={o.id} className="flex items-center gap-3 rounded-md border border-border-input px-3 py-3 text-body">
              <GripVertical className="size-4 text-muted" />
              <span className="text-muted">{i + 1}</span>
              {o.label}
            </li>
          ))}
        </ol>
      );
    case "GRID":
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-body-small">
            <thead>
              <tr>
                <th />
                {q.options.map((c) => (
                  <th key={c.id} className="px-3 pb-2 font-medium text-text-secondary">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {q.rows.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="py-3 pr-3">{r.label}</td>
                  {q.options.map((c) => (
                    <td key={c.id} className="text-center">
                      <span className="inline-block size-5 rounded-full border border-border-strong align-middle" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "FILE":
      return (
        <div className={cn(box, "max-w-[320px] gap-2 text-text-secondary")}>
          <Upload className="size-5" />
          파일 선택
        </div>
      );
  }
}
