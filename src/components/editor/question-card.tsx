"use client";

/* eslint-disable react-hooks/refs -- dnd-kit의 useSortable이 돌려주는 attributes·listeners를 ref 접근으로 잘못 잡는다 (정상 사용법) */

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { QuestionPreview } from "@/components/question-preview";
import { Switch } from "@/components/ui/switch";
import type { FormEditor } from "@/lib/editor";
import {
  QUESTION_TYPES,
  QUESTION_TYPE_LABEL,
  typeChangeFields,
  usesOptions,
  type Question,
  type QuestionType,
} from "@/lib/form-types";
import { cn } from "@/lib/utils";
import { CommitInput } from "./commit-input";
import { OptionsEditor } from "./options-editor";

type Props = {
  question: Question;
  editor: FormEditor;
  active: boolean;
  onActivate: () => void;
};

const iconButton = "rounded-md p-2 text-text hover:bg-disabled";

function ScaleEditor({ question, editor }: { question: Question; editor: FormEditor }) {
  const v = question.validation ?? {};
  const min = Number(v.min ?? 1);
  const max = Number(v.max ?? 5);
  const save = (patch: Record<string, unknown>) => {
    const next: Record<string, unknown> = { min, max, minLabel: v.minLabel, maxLabel: v.maxLabel, ...patch };
    for (const k of ["minLabel", "maxLabel"]) if (!next[k]) delete next[k];
    editor.updateQuestion(question.id, { validation: next });
  };
  const select = "h-12 rounded-md border border-border-input bg-surface px-3 text-body";
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-body">
        <select className={select} value={min} onChange={(e) => save({ min: Number(e.target.value) })} aria-label="시작 값">
          <option value={0}>0</option>
          <option value={1}>1</option>
        </select>
        부터
        <select className={select} value={max} onChange={(e) => save({ max: Number(e.target.value) })} aria-label="끝 값">
          {Array.from({ length: 9 }, (_, i) => i + 2).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        까지
      </div>
      {(["minLabel", "maxLabel"] as const).map((k, i) => (
        <div key={k} className="flex items-center gap-3">
          <span className="w-5 text-center text-body-small text-muted">{i === 0 ? min : max}</span>
          <CommitInput
            value={String(v[k] ?? "")}
            maxLength={50}
            placeholder={i === 0 ? "시작 라벨 (선택)" : "끝 라벨 (선택)"}
            className="h-12 rounded-md border border-border-input bg-surface px-4 text-body focus:border-brand"
            onCommit={(value) => save({ [k]: value })}
          />
        </div>
      ))}
    </div>
  );
}

export function QuestionCard({ question: q, editor, active, onActivate }: Props) {
  const { editable } = editor;
  const sortable = useSortable({ id: q.id, disabled: !editable });
  const [showDescription, setShowDescription] = useState(false);
  const style = { transform: CSS.Transform.toString(sortable.transform), transition: sortable.transition };

  const changeType = (type: QuestionType) =>
    editor.updateQuestion(q.id, { type, ...typeChangeFields(type, q.type) });

  return (
    <div
      ref={sortable.setNodeRef}
      style={style}
      id={`question-${q.id}`}
      className={cn("group relative scroll-mt-24 py-6", sortable.isDragging && "z-10 opacity-60")}
    >
      {editable && (
        <button
          type="button"
          aria-label="질문 순서 바꾸기"
          className={cn(
            "absolute top-1 left-1/2 -translate-x-1/2 cursor-grab touch-none rounded-md p-1 text-muted opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
            active && "opacity-100",
          )}
          {...sortable.attributes}
          {...sortable.listeners}
        >
          <GripVertical className="size-4 rotate-90" />
        </button>
      )}

      {active && editable ? (
        <div className="space-y-4">
          <select
            value={q.type}
            onChange={(e) => changeType(e.target.value as QuestionType)}
            aria-label="질문 유형"
            className="h-10 rounded-md border border-border-input bg-surface px-3 text-body-small font-medium"
          >
            {QUESTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {QUESTION_TYPE_LABEL[t]}
              </option>
            ))}
          </select>

          <CommitInput
            required
            value={q.title}
            maxLength={500}
            aria-label="질문 제목"
            placeholder="질문"
            autoFocus
            className="h-12 rounded-md border border-border-input bg-surface px-4 text-body font-semibold focus:border-brand"
            onCommit={(title) => editor.updateQuestion(q.id, { title })}
          />

          {q.description !== null || showDescription ? (
            <CommitInput
              value={q.description ?? ""}
              maxLength={5000}
              aria-label="질문 설명"
              placeholder="설명"
              className="h-10 rounded-md border border-border-input bg-surface px-4 text-body-small focus:border-brand"
              onCommit={(description) => editor.updateQuestion(q.id, { description: description || null })}
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowDescription(true)}
              className="flex items-center gap-2 text-body-small font-medium text-text-secondary"
            >
              <Plus className="size-4" />
              설명 추가
            </button>
          )}

          {q.type === "GRID" ? (
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="mb-3 text-label">행</p>
                <OptionsEditor
                  items={q.rows}
                  min={1}
                  itemLabel="행"
                  addLabel="행 추가"
                  marker="number"
                  onChange={(rows) => editor.updateQuestion(q.id, { rows })}
                />
              </div>
              <div>
                <p className="mb-3 text-label">열</p>
                <OptionsEditor
                  items={q.options}
                  min={2}
                  itemLabel="열"
                  addLabel="열 추가"
                  marker="number"
                  onChange={(options) => editor.updateQuestion(q.id, { options })}
                />
              </div>
            </div>
          ) : usesOptions(q.type) ? (
            <OptionsEditor
              items={q.options}
              min={2}
              itemLabel="선택지"
              addLabel="선택지 추가"
              marker={q.type === "MULTI_CHOICE" ? "square" : q.type === "RANKING" ? "number" : "circle"}
              onChange={(options) => editor.updateQuestion(q.id, { options })}
            />
          ) : q.type === "SCALE" ? (
            <ScaleEditor question={q} editor={editor} />
          ) : (
            <QuestionPreview question={q} />
          )}

          <div className="flex items-center justify-end gap-1 pt-2">
            {editor.sections.length > 1 && (
              <select
                aria-label="다른 섹션으로 이동"
                value=""
                className="mr-2 h-9 rounded-md border border-border bg-surface px-2 text-body-small"
                onChange={(e) => e.target.value && editor.moveQuestion(q.id, Number(e.target.value))}
              >
                <option value="">섹션 이동</option>
                {editor.sections
                  .filter((x) => x.id !== q.sectionId)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                    </option>
                  ))}
              </select>
            )}
            <button type="button" aria-label="질문 복제" className={iconButton} onClick={() => editor.duplicateQuestion(q.id)}>
              <Copy className="size-5" />
            </button>
            <button type="button" aria-label="질문 삭제" className={iconButton} onClick={() => editor.deleteQuestion(q.id)}>
              <Trash2 className="size-5" />
            </button>
            <span className="mx-2 h-6 w-px bg-border" />
            <label className="flex items-center gap-2 text-body-small">
              <Switch checked={q.required} onCheckedChange={(required) => editor.updateQuestion(q.id, { required })} />
              필수
            </label>
          </div>
        </div>
      ) : (
        <div
          role={editable ? "button" : undefined}
          tabIndex={editable ? 0 : undefined}
          onClick={editable ? onActivate : undefined}
          onKeyDown={(e) => editable && (e.key === "Enter" || e.key === " ") && onActivate()}
          className={cn("space-y-3 rounded-md", editable && "cursor-pointer")}
        >
          <h3 className="text-body font-semibold">
            {q.title}
            {q.required && <span className="ml-1 text-error">*</span>}
          </h3>
          {q.description && <p className="text-body-small text-text-secondary">{q.description}</p>}
          <QuestionPreview question={q} />
        </div>
      )}
    </div>
  );
}
