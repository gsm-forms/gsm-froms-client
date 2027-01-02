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
import { CoverField } from "@/components/editor/cover-field";
import { FormLoadError } from "@/components/form-load-error";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { useParams } from "next/navigation";
import { useConfirm } from "@/components/confirm-provider";
import { useState } from "react";
import { ConflictDialog } from "@/components/editor/conflict-dialog";
import { useResponseCount } from "@/lib/results";
import { EditorHeader } from "@/components/editor/editor-header";
import { LogicDialog } from "@/components/editor/logic-dialog";
import { CommitInput } from "@/components/editor/commit-input";
import { QuestionCard } from "@/components/editor/question-card";
import { Button } from "@/components/ui/button";
import { useFormEditor, type FormEditor } from "@/lib/editor";
import type { Section } from "@/lib/form-types";
import { cn } from "@/lib/utils";


/** 피그마 Outline: 목차 220(오른쪽 24 여백). 섹션 제목은 "1  기본 정보", 질문은 40 높이 메뉴 항목 */
function Toc({ editor, activeId }: { editor: FormEditor; activeId: number | null }) {
  return (
    <nav
      aria-label="목차"
      className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] w-[220px] shrink-0 flex-col gap-1 overflow-y-auto pr-6 lg:flex"
    >
      <p className="pb-1 pl-4 text-caption text-muted">목차</p>
      {editor.sections.map((s, i) => (
        <div key={s.id} className="flex flex-col gap-1">
          <a href={`#section-${s.id}`} className="truncate pt-3 pb-1 pl-4 text-label whitespace-pre hover:underline">
            {`${i + 1}  ${s.title}`}
          </a>
          {editor.questionsOf(s.id).map((q) => (
            <a
              key={q.id}
              href={`#question-${q.id}`}
              className={cn(
                "flex h-10 items-center rounded-md px-4 text-[14px] leading-5",
                activeId === q.id ? "bg-tint font-semibold text-text" : "font-medium text-text-secondary hover:bg-disabled",
              )}
            >
              <span className="truncate">{q.title}</span>
            </a>
          ))}
        </div>
      ))}
    </nav>
  );
}

/** 피그마 Section 카드: 모서리 16. 첫 섹션 카드 위쪽에는 폼 제목과 설명이 들어간다 */
function SectionCard({
  section,
  index,
  total,
  editor,
  activeId,
  setActiveId,
  onOpenLogic,
}: {
  section: Section;
  index: number;
  total: number;
  editor: FormEditor;
  activeId: number | null;
  setActiveId: (id: number | null) => void;
  onOpenLogic: () => void;
}) {
  const confirm = useConfirm();
  const form = editor.form!;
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

  const sectionButton = "grid size-10 place-items-center rounded-md text-text hover:bg-disabled disabled:text-placeholder disabled:hover:bg-transparent";

  return (
    <section id={`section-${section.id}`} className="group/section flex scroll-mt-24 flex-col overflow-hidden rounded-2xl border border-border bg-surface">
      {index === 0 && (
        <div className="flex flex-col gap-2 px-5 sm:px-10 pt-8 pb-6">
          <CoverField formId={form.id} coverUrl={form.cover?.url} editable={editor.editable} setCover={editor.setCover} />
          {editor.editable ? (
            <>
              <CommitInput
                required
                value={form.title}
                maxLength={120}
                aria-label="폼 제목"
                className="text-h1"
                onCommit={(title) => editor.updateInfo({ title })}
              />
              <CommitInput
                multiline
                value={form.description ?? ""}
                maxLength={5000}
                aria-label="폼 설명"
                placeholder="폼 설명"
                className="text-body-small text-text-secondary"
                onCommit={(description) => editor.updateInfo({ description: description || null })}
              />
            </>
          ) : (
            <>
              <h1 className="text-h1">{form.title}</h1>
              {form.description && <p className="text-body-small text-text-secondary">{form.description}</p>}
            </>
          )}
        </div>
      )}

      <div className={cn("flex items-start gap-4 px-5 sm:px-10 pb-6", index === 0 ? "pt-2" : "pt-8")}>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-caption text-text-secondary">
            섹션 {index + 1} / {total}
          </p>
          {editor.editable ? (
            <CommitInput
              required
              value={section.title}
              maxLength={120}
              aria-label="섹션 제목"
              className="text-h3"
              onCommit={(title) => editor.updateSection(section.id, { title })}
            />
          ) : (
            <h2 className="text-h3">{section.title}</h2>
          )}
        </div>
        {/* 피그마에는 없는 섹션 이동·삭제. 마우스를 올리거나 키보드로 들어오면 보인다 */}
        {editor.editable && total > 1 && (
          <div className="flex shrink-0 items-center opacity-0 group-hover/section:opacity-100 focus-within:opacity-100">
            <button type="button" aria-label="섹션 위로" disabled={index === 0 || editor.saving} className={sectionButton} onClick={() => editor.moveSection(section.id, -1)}>
              <ChevronUp className="size-5" />
            </button>
            <button type="button" aria-label="섹션 아래로" disabled={index === total - 1 || editor.saving} className={sectionButton} onClick={() => editor.moveSection(section.id, 1)}>
              <ChevronDown className="size-5" />
            </button>
            <button
              type="button"
              aria-label="섹션 삭제"
              className={sectionButton}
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

      {questions.length === 0 && (
        <div className="relative px-5 sm:px-10 py-10 text-center text-body-small text-muted">
          <span className="absolute inset-x-10 top-0 h-px bg-border" aria-hidden />
          아직 질문이 없어요
        </div>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
          {questions.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              editor={editor}
              active={activeId === q.id}
              onActivate={() => setActiveId(q.id)}
              onOpenLogic={onOpenLogic}
            />
          ))}
        </SortableContext>
      </DndContext>
    </section>
  );
}

export default function EditorPage() {
  const params = useParams<{ formId: string }>();
  const formId = Number(params.formId);
  const editor = useFormEditor(formId);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [logicOpen, setLogicOpen] = useState(false);
  const { form } = editor;
  const { data: responseCount } = useResponseCount(Number(params.formId), !!form && form.status !== "DRAFT");

  if (editor.isPending) return <div className="min-h-dvh" aria-busy="true" />;
  if (!form) {
    return <FormLoadError error={editor.loadError} what="편집 화면" />;
  }

  // 질문 추가·섹션 추가 줄은 선택한 질문이 있는 섹션 바로 아래(없으면 마지막 섹션 아래)에 붙는다
  const activeSectionId = editor.sections.find((s) => editor.questionsOf(s.id).some((q) => q.id === activeId))?.id;
  const addRowAfter = activeSectionId ?? editor.sections.at(-1)?.id;

  const addQuestion = async (sectionId: number) => {
    const q = await editor.addQuestion(sectionId, { type: "SHORT_TEXT", title: "새 질문" });
    if (q) setActiveId(q.id);
  };
  const addSection = async () => {
    await editor.addSection(`섹션 ${editor.sections.length + 1}`);
  };
  /** 새 폼은 섹션이 하나도 없다. 섹션을 만들고 바로 첫 질문까지 넣는다 */
  const addFirstQuestion = async () => {
    const section = await editor.addSection("섹션 1");
    if (section) await addQuestion(section.id);
  };

  const addRow = (sectionId: number) => (
    <div className="flex items-center gap-2">
      <Button variant="secondary" onClick={() => addQuestion(sectionId)}>
        <Plus className="size-4" strokeWidth={1.9} />
        질문 추가
      </Button>
      <Button variant="secondary" onClick={addSection}>
        <Plus className="size-4" strokeWidth={1.9} />
        섹션 추가
      </Button>
    </div>
  );

  return (
    <div className="min-h-dvh bg-canvas">
      <EditorHeader formId={form.id} active="questions" title={form.title} status={form.status} saving={editor.saving} hasError={!!editor.error} conflict={!!editor.conflict} history={editor.editable ? editor.history : undefined} responseCount={responseCount} />
      <ConflictDialog editor={editor} />
      {editor.editable && <LogicDialog editor={editor} open={logicOpen} onOpenChange={setLogicOpen} />}
      {!editor.editable && (
        <div role="status" className="bg-warning-bg px-6 py-3 text-center text-body-small text-warning">
          초안이나 일시정지 상태에서만 수정할 수 있어요
        </div>
      )}
      {/* 피그마 E1: 목차 220 · 캔버스 640 · 오른쪽 균형 칸 220 */}
      <div data-figma-id="156:900" className="flex justify-center px-3 pt-8 pb-20 sm:px-10">
        <div className="flex w-full max-w-[1200px] items-start justify-between gap-6">
          <Toc editor={editor} activeId={activeId} />
          <main className="flex w-full max-w-[640px] min-w-0 flex-col gap-4">
            {editor.sections.map((s, i) => (
              <div key={s.id} className="contents">
                <SectionCard
                  section={s}
                  index={i}
                  total={editor.sections.length}
                  editor={editor}
                  activeId={activeId}
                  setActiveId={setActiveId}
                  onOpenLogic={() => setLogicOpen(true)}
                />
                {editor.editable && addRowAfter === s.id && addRow(s.id)}
              </div>
            ))}

            {editor.sections.length === 0 && (
              <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface px-5 sm:px-10 pt-8 pb-10">
                {editor.editable ? (
                  <CommitInput required value={form.title} maxLength={120} aria-label="폼 제목" className="text-h1" onCommit={(title) => editor.updateInfo({ title })} />
                ) : (
                  <h1 className="text-h1">{form.title}</h1>
                )}
                <p className="mt-6 text-center text-body-small text-text-secondary">아직 질문이 없어요</p>
                {editor.editable && (
                  <Button className="mx-auto mt-2" onClick={addFirstQuestion}>
                    <Plus className="size-4" />
                    첫 질문 추가
                  </Button>
                )}
              </div>
            )}
          </main>
          <div className="hidden w-[220px] shrink-0 xl:block" aria-hidden />
        </div>
      </div>
    </div>
  );
}
