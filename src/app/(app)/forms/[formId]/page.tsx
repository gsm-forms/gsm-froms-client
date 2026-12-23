"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useConfirm } from "@/components/confirm-provider";
import { useState } from "react";
import { ConflictDialog } from "@/components/editor/conflict-dialog";
import { EditorHeader } from "@/components/editor/editor-header";
import { LogicDialog } from "@/components/editor/logic-dialog";
import { CommitInput } from "@/components/editor/commit-input";
import { QuestionCard } from "@/components/editor/question-card";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { useFormEditor, type FormEditor } from "@/lib/editor";
import type { Section } from "@/lib/form-types";
import { cn } from "@/lib/utils";

function Toc({ editor, activeId }: { editor: FormEditor; activeId: number | null }) {
  return (
    <nav aria-label="목차" className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] w-[220px] shrink-0 overflow-y-auto lg:block">
      <p className="px-3 text-caption text-muted">목차</p>
      <ol className="mt-3 space-y-1">
        {editor.sections.map((s, i) => (
          <li key={s.id}>
            <a href={`#section-${s.id}`} className="block rounded-md px-3 py-2 text-body-small font-semibold hover:bg-disabled">
              {i + 1} {s.title}
            </a>
            <ul>
              {editor.questionsOf(s.id).map((q) => (
                <li key={q.id}>
                  <a
                    href={`#question-${q.id}`}
                    className={cn(
                      "block truncate rounded-md px-3 py-2 text-body-small text-text-secondary hover:bg-disabled",
                      activeId === q.id && "bg-tint text-text",
                    )}
                  >
                    {q.title}
                  </a>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function SectionCard({
  section,
  index,
  total,
  editor,
  activeId,
  setActiveId,
}: {
  section: Section;
  index: number;
  total: number;
  editor: FormEditor;
  activeId: number | null;
  setActiveId: (id: number | null) => void;
}) {
  const confirm = useConfirm();
  const questions = editor.questionsOf(section.id);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const ids = questions.map((q) => q.id);
    const next = arrayMove(ids, ids.indexOf(Number(active.id)), ids.indexOf(Number(over.id)));
    editor.reorderQuestions(section.id, next);
  };

  const addQuestion = async () => {
    const q = await editor.addQuestion(section.id, { type: "SHORT_TEXT", title: "새 질문" });
    if (q) setActiveId(q.id);
  };

  return (
    <section id={`section-${section.id}`} className="scroll-mt-24 rounded-lg border border-border bg-surface px-8 py-8">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-caption text-muted">
            섹션 {index + 1} / {total}
          </p>
          {editor.editable ? (
            <CommitInput
              required
              value={section.title}
              maxLength={120}
              aria-label="섹션 제목"
              className="mt-1 text-h3 font-semibold"
              onCommit={(title) => editor.updateSection(section.id, { title })}
            />
          ) : (
            <h2 className="mt-1 text-h3 font-semibold">{section.title}</h2>
          )}
        </div>
        {editor.editable && total > 1 && (
          <div className="flex shrink-0 items-center">
            <button type="button" aria-label="섹션 위로" disabled={index === 0 || editor.saving} className="rounded-md p-2 hover:bg-disabled disabled:opacity-30" onClick={() => editor.moveSection(section.id, -1)}>
              <ChevronUp className="size-5" />
            </button>
            <button type="button" aria-label="섹션 아래로" disabled={index === total - 1 || editor.saving} className="rounded-md p-2 hover:bg-disabled disabled:opacity-30" onClick={() => editor.moveSection(section.id, 1)}>
              <ChevronDown className="size-5" />
            </button>
          <button
            type="button"
            aria-label="섹션 삭제"
            className="rounded-md p-2 text-text hover:bg-disabled"
            onClick={async () => {
              const ok = await confirm({
                title: "섹션을 삭제할까요?",
                description: `“${section.title}” 섹션과 안의 질문 ${questions.length}개가 함께 삭제돼요.`,
                confirmLabel: "삭제",
                danger: true,
              });
              if (ok) editor.deleteSection(section.id);
            }}
          >
            <Trash2 className="size-5" />
          </button>
          </div>
        )}
      </div>
      <hr className="mt-4 border-border" />

      {questions.length === 0 && <p className="py-10 text-center text-body-small text-muted">아직 질문이 없어요</p>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
          <div className="divide-y divide-border">
            {questions.map((q) => (
              <QuestionCard
                key={q.id}
                question={q}
                editor={editor}
                active={activeId === q.id}
                onActivate={() => setActiveId(q.id)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {editor.editable && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={addQuestion}>
          <Plus className="size-4" />
          질문 추가
        </Button>
      )}
    </section>
  );
}

export default function EditorPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const editor = useFormEditor(formId);
  const [activeId, setActiveId] = useState<number | null>(null);
  const { form } = editor;

  if (editor.isPending) return <div className="min-h-dvh" aria-busy="true" />;
  if (!form) {
    const notFound = editor.loadError instanceof ApiError && editor.loadError.status === 404;
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div className="space-y-4">
          <p className="text-h3">{notFound ? "폼을 찾을 수 없어요" : "폼을 불러오지 못했어요"}</p>
          <Link href="/" className="text-label text-brand hover:text-brand-hover">
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const addSection = async () => {
    await editor.addSection(`섹션 ${editor.sections.length + 1}`);
  };

  /** 새 폼은 섹션이 하나도 없다. 섹션을 만들고 바로 첫 질문까지 넣는다 */
  const addFirstQuestion = async () => {
    const section = await editor.addSection("섹션 1");
    if (!section) return;
    const q = await editor.addQuestion(section.id, { type: "SHORT_TEXT", title: "새 질문" });
    if (q) setActiveId(q.id);
  };

  return (
    <div className="min-h-dvh bg-canvas pb-24">
      <EditorHeader formId={form.id} active="questions" title={form.title} status={form.status} saving={editor.saving} hasError={!!editor.error} />
      <ConflictDialog editor={editor} />
      {(editor.error || !editor.editable) && (
        <div
          role="status"
          className={cn(
            "px-6 py-3 text-center text-body-small",
            editor.error ? "bg-error-bg text-error" : "bg-warning-bg text-warning",
          )}
        >
          {editor.error ?? "초안이나 일시정지 상태에서만 수정할 수 있어요"}
        </div>
      )}
      <div className="mx-auto mt-8 flex max-w-[1200px] gap-10 px-6">
        <Toc editor={editor} activeId={activeId} />
        <main className="mx-auto w-full max-w-[720px] space-y-6">
          <div className="rounded-lg border border-border bg-surface px-8 py-8">
            {editor.editable ? (
              <>
                <CommitInput
                  required
                  value={form.title}
                  maxLength={120}
                  aria-label="폼 제목"
                  className="text-h1 font-bold"
                  onCommit={(title) => editor.updateInfo({ title })}
                />
                <CommitInput
                  multiline
                  value={form.description ?? ""}
                  maxLength={5000}
                  aria-label="폼 설명"
                  placeholder="폼 설명"
                  className="mt-2 text-body-small text-text-secondary"
                  onCommit={(description) => editor.updateInfo({ description: description || null })}
                />
              </>
            ) : (
              <>
                <h1 className="text-h1 font-bold">{form.title}</h1>
                {form.description && <p className="mt-2 text-body-small text-text-secondary">{form.description}</p>}
              </>
            )}
          </div>

          {editor.editable && (
            <div className="flex justify-end">
              <LogicDialog editor={editor} />
            </div>
          )}

          {editor.sections.map((s, i) => (
            <SectionCard
              key={s.id}
              section={s}
              index={i}
              total={editor.sections.length}
              editor={editor}
              activeId={activeId}
              setActiveId={setActiveId}
            />
          ))}

          {editor.editable && editor.sections.length === 0 && (
            <div className="rounded-lg border border-dashed border-border bg-surface px-8 py-12 text-center">
              <p className="text-body-small text-text-secondary">아직 질문이 없어요</p>
              <Button className="mt-4" onClick={addFirstQuestion}>
                <Plus className="size-4" />
                첫 질문 추가
              </Button>
            </div>
          )}

          {editor.editable && editor.sections.length > 0 && (
            <Button variant="secondary" size="sm" onClick={addSection}>
              <Plus className="size-4" />
              섹션 추가
            </Button>
          )}
        </main>
      </div>
    </div>
  );
}
