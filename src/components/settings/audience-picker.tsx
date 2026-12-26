"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ApiError } from "@/lib/api";
import type { Audience } from "@/lib/form-types";
import { isAudienceComplete, useAudiencePreview, useStudentSearch, errorMessage, type Student } from "@/lib/publishing";
import { cn } from "@/lib/utils";
import { RadioCard } from "./fields";

type Props = {
  formId: number;
  /** 저장된 대상을 아직 모르면 null. 아무것도 고르지 않은 것으로 보여 준다 */
  value: Audience | null;
  onChange: (value: Audience) => void;
  /** 저장된 지정 학생의 이름·학번 */
  students?: Student[];
  /** 저장된 대상을 불러오지 못한 이유 */
  loadError?: unknown;
};

const GRADES = [1, 2, 3];
// 서버가 학년마다 4개 반만 받는다
const CLASS_NUMS = [1, 2, 3, 4];
const selectClass = "h-10 rounded-md border border-border-input bg-surface px-3 text-body-small";

function PreviewLine({ formId, value }: { formId: number; value: Audience }) {
  const { data, error, isFetching } = useAudiencePreview(formId, value);
  if (!isAudienceComplete(value)) {
    return <p className="text-caption text-muted">대상을 한 개 이상 골라 주세요</p>;
  }
  if (error) {
    // 입력값 검증 실패는 서버 문구로는 뭘 고쳐야 할지 알 수 없다
    const invalid = error instanceof ApiError && error.code === "VALIDATION_FAILED" && error.details;
    return <p className="text-caption text-error">{invalid ? "고른 대상이 올바르지 않아요. 다시 골라 주세요" : errorMessage(error)}</p>;
  }
  if (!data) return <p className="text-caption text-muted">{isFetching ? "대상 인원을 계산하는 중…" : null}</p>;
  return (
    <p className="text-body-small font-medium">
      응답 대상 <span className="text-brand">{data.after}명</span>
    </p>
  );
}

function StudentPicker({
  value,
  onChange,
  students = [],
}: {
  value: number[];
  onChange: (ids: number[]) => void;
  students?: Student[];
}) {
  const [input, setInput] = useState("");
  const [keyword, setKeyword] = useState("");
  // 고른 학생의 이름은 검색 결과에서 가져와 기억해 둔다 (서버가 id로만 저장하므로)
  const [known, setKnown] = useState<Record<number, Student>>(() => Object.fromEntries(students.map((s) => [s.id, s])));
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

export function AudiencePicker({ formId, value, onChange, students, loadError }: Props) {
  const [grade, setGrade] = useState(1);
  const [classNum, setClassNum] = useState(1);

  return (
    <div className="flex flex-col">
      <RadioCard
        name="audience"
        label="전교생"
        checked={value?.type === "ALL"}
        onSelect={() => onChange({ type: "ALL" })}
      />
      <RadioCard
        name="audience"
        label="학년"
        checked={value?.type === "GRADE"}
        onSelect={() => onChange({ type: "GRADE", grades: [] })}
      >
        {value?.type === "GRADE" && (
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
        checked={value?.type === "CLASS"}
        onSelect={() => onChange({ type: "CLASS", classes: [] })}
      >
        {value?.type === "CLASS" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Select
                size="sm"
                className="w-28"
                aria-label="학년"
                value={String(grade)}
                onValueChange={(v) => setGrade(Number(v))}
                options={GRADES.map((g) => ({ value: String(g), label: `${g}학년` }))}
              />
              <Select
                size="sm"
                className="w-28"
                aria-label="반"
                value={String(classNum)}
                onValueChange={(v) => setClassNum(Number(v))}
                options={CLASS_NUMS.map((n) => ({ value: String(n), label: `${n}반` }))}
              />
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
        checked={value?.type === "CUSTOM"}
        onSelect={() => onChange({ type: "CUSTOM", studentIds: [] })}
      >
        {value?.type === "CUSTOM" && <StudentPicker value={value.studentIds} students={students} onChange={(studentIds) => onChange({ type: "CUSTOM", studentIds })} />}
      </RadioCard>
      <div className="pt-4">
        {value ? (
          <PreviewLine formId={formId} value={value} />
        ) : loadError ? (
          <p className="text-caption text-error">
            저장된 응답 대상을 불러오지 못했어요. 바꾸지 않으면 그대로 유지돼요.
          </p>
        ) : (
          <p className="text-caption text-muted">저장된 응답 대상을 불러오는 중…</p>
        )}
      </div>
    </div>
  );
}
