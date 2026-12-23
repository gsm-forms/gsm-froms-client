"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Audience } from "@/lib/form-types";
import { isAudienceComplete, useAudiencePreview, useStudentSearch, errorMessage, type Student } from "@/lib/publishing";
import { cn } from "@/lib/utils";
import { RadioCard } from "./fields";

type Props = {
  formId: number;
  value: Audience;
  onChange: (value: Audience) => void;
  /** 서버에 저장된 대상을 읽을 수 없어서, 바꾸기 전에는 현재 값을 모른다고 알려 준다 */
  touched: boolean;
};

const GRADES = [1, 2, 3];
const selectClass = "h-10 rounded-md border border-border-input bg-surface px-3 text-body-small";

function PreviewLine({ formId, value }: { formId: number; value: Audience }) {
  const { data, error, isFetching } = useAudiencePreview(formId, value);
  if (!isAudienceComplete(value)) {
    return <p className="text-caption text-muted">대상을 한 개 이상 골라 주세요</p>;
  }
  if (error) return <p className="text-caption text-error">{errorMessage(error)}</p>;
  if (!data) return <p className="text-caption text-muted">{isFetching ? "대상 인원을 계산하는 중…" : null}</p>;
  return (
    <p className="text-body-small font-medium">
      응답 대상 <span className="text-brand">{data.after}명</span>
      {(data.added > 0 || data.removed > 0) && (
        <span className="ml-2 text-caption font-normal text-text-secondary">
          (현재 설정보다 +{data.added} / -{data.removed})
        </span>
      )}
    </p>
  );
}

function StudentPicker({ value, onChange }: { value: number[]; onChange: (ids: number[]) => void }) {
  const [input, setInput] = useState("");
  const [keyword, setKeyword] = useState("");
  // 고른 학생의 이름은 검색 결과에서 가져와 기억해 둔다 (서버가 id로만 저장하므로)
  const [known, setKnown] = useState<Record<number, Student>>({});
  const { data, error, isFetching } = useStudentSearch(keyword);

  const add = (s: Student) => {
    setKnown((k) => ({ ...k, [s.id]: s }));
    if (!value.includes(s.id)) onChange([...value, s.id]);
  };

  return (
    <div className="space-y-3">
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setKeyword(input.trim());
        }}
      >
        <input
          className={`${selectClass} h-10 min-w-0 flex-1 px-3`}
          aria-label="학생 검색"
          placeholder="이름 또는 학번"
          value={input}
          maxLength={50}
          onChange={(e) => setInput(e.target.value)}
        />
        <Button type="submit" variant="secondary" size="sm">
          검색
        </Button>
      </form>
      {error && <p className="text-caption text-error">{errorMessage(error)}</p>}
      {keyword && !error && (
        <ul className="max-h-48 divide-y divide-border overflow-y-auto rounded-md border border-border bg-surface">
          {isFetching && <li className="px-3 py-2 text-caption text-muted">찾는 중…</li>}
          {data?.length === 0 && <li className="px-3 py-2 text-caption text-muted">검색 결과가 없어요</li>}
          {data?.map((s) => {
            const picked = value.includes(s.id);
            return (
              <li key={s.id} className="flex items-center justify-between px-3 py-2 text-body-small">
                <span>
                  {s.name} <span className="text-muted">{s.studentNumber}</span>
                </span>
                <Button type="button" size="sm" variant={picked ? "ghost" : "secondary"} disabled={picked} onClick={() => add(s)}>
                  {picked ? "추가됨" : "추가"}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((id) => (
            <li key={id} className="flex items-center gap-1 rounded-full bg-accent py-1 pr-1 pl-3 text-caption font-medium">
              {known[id] ? `${known[id].name} ${known[id].studentNumber}` : `학생 #${id}`}
              <button
                type="button"
                aria-label={`${known[id]?.name ?? id} 빼기`}
                className="rounded-full p-1 hover:bg-brand-subtle"
                onClick={() => onChange(value.filter((x) => x !== id))}
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AudiencePicker({ formId, value, onChange, touched }: Props) {
  const [grade, setGrade] = useState(1);
  const [classNum, setClassNum] = useState(1);

  return (
    <div className="space-y-3">
      <RadioCard
        name="audience"
        label="전교생"
        description="재학 중인 모든 학생"
        checked={value.type === "ALL"}
        onSelect={() => onChange({ type: "ALL" })}
      />
      <RadioCard
        name="audience"
        label="학년"
        description="선택한 학년의 학생"
        checked={value.type === "GRADE"}
        onSelect={() => onChange({ type: "GRADE", grades: [] })}
      >
        {value.type === "GRADE" && (
          <div className="flex gap-2">
            {GRADES.map((g) => {
              const on = value.grades.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    onChange({
                      type: "GRADE",
                      grades: on ? value.grades.filter((x) => x !== g) : [...value.grades, g].sort(),
                    })
                  }
                  className={cn(
                    "h-10 rounded-md border px-4 text-body-small font-medium",
                    on ? "border-brand bg-brand text-white" : "border-border-input bg-surface hover:border-border-strong",
                  )}
                >
                  {g}학년
                </button>
              );
            })}
          </div>
        )}
      </RadioCard>
      <RadioCard
        name="audience"
        label="학년·반"
        description="선택한 반의 학생"
        checked={value.type === "CLASS"}
        onSelect={() => onChange({ type: "CLASS", classes: [] })}
      >
        {value.type === "CLASS" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <select className={selectClass} value={grade} onChange={(e) => setGrade(Number(e.target.value))} aria-label="학년">
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}학년
                  </option>
                ))}
              </select>
              <select className={selectClass} value={classNum} onChange={(e) => setClassNum(Number(e.target.value))} aria-label="반">
                {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}반
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={value.classes.some((c) => c.grade === grade && c.classNum === classNum)}
                onClick={() =>
                  onChange({
                    type: "CLASS",
                    classes: [...value.classes, { grade, classNum }].sort(
                      (a, b) => a.grade - b.grade || a.classNum - b.classNum,
                    ),
                  })
                }
              >
                추가
              </Button>
            </div>
            {value.classes.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {value.classes.map((c) => (
                  <li
                    key={`${c.grade}-${c.classNum}`}
                    className="flex items-center gap-1 rounded-full bg-accent py-1 pr-1 pl-3 text-caption font-medium"
                  >
                    {c.grade}학년 {c.classNum}반
                    <button
                      type="button"
                      aria-label={`${c.grade}학년 ${c.classNum}반 빼기`}
                      className="rounded-full p-1 hover:bg-brand-subtle"
                      onClick={() =>
                        onChange({
                          type: "CLASS",
                          classes: value.classes.filter((x) => !(x.grade === c.grade && x.classNum === c.classNum)),
                        })
                      }
                    >
                      <X className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </RadioCard>
      <RadioCard
        name="audience"
        label="지정 학생"
        description="이름이나 학번으로 찾아서 직접 고른 학생"
        checked={value.type === "CUSTOM"}
        onSelect={() => onChange({ type: "CUSTOM", studentIds: [] })}
      >
        {value.type === "CUSTOM" && <StudentPicker value={value.studentIds} onChange={(studentIds) => onChange({ type: "CUSTOM", studentIds })} />}
      </RadioCard>
      <div className="pt-1">
        <PreviewLine formId={formId} value={value} />
        {!touched && (
          <p className="mt-1 text-caption text-muted">
            이미 저장한 응답 대상은 이 화면에서 불러올 수 없어요. 바꾸지 않으면 그대로 유지돼요.
          </p>
        )}
      </div>
    </div>
  );
}
