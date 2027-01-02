"use client";

/* eslint-disable react-hooks/refs -- dnd-kit의 useSortable이 돌려주는 attributes·listeners를 ref 접근으로 잘못 잡는다 (정상 사용법) */

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, Copy, GripVertical, MoreVertical, Plus, createLucideIcon } from "lucide-react";
import { useState } from "react";
import { QuestionPreview } from "@/components/question-preview";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { CAPACITY_TYPES, MAX_CAPACITY, useOptionSeats, useSetCapacity } from "@/lib/capacity";
import { Switch } from "@/components/ui/switch";
import type { FormEditor } from "@/lib/editor";
import {
  QUESTION_TYPE_GROUPS,
  canShuffle,
  QUESTION_TYPE_LABEL,
  typeChangeFields,
  usesOptions,
  type LogicRule,
  type Question,
  type QuestionType,
} from "@/lib/form-types";
import { cn } from "@/lib/utils";
import { CommitInput } from "./commit-input";
import { OptionsEditor } from "./options-editor";
import { fileLimits, MAX_FILE_MB, MAX_FILES } from "@/lib/response-files";

type Props = {
  question: Question;
  editor: FormEditor;
  active: boolean;
  onActivate: () => void;
  /** 더보기 메뉴의 "답변별로 다음 섹션 정하기" */
  onOpenLogic: () => void;
};

// 피그마의 휴지통은 안쪽 세로줄이 없다. lucide의 휴지통에는 줄이 있어 따로 그린다
const Trash = createLucideIcon("trash-plain", [
  ["path", { d: "M3 6h18", key: "lid" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", key: "body" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2", key: "handle" }],
]);

// 피그마 GSM/Icon button: 40×40, 아이콘 20
const iconButton = "grid size-10 shrink-0 place-items-center rounded-md text-text hover:bg-disabled";

function ScaleEditor({ question, editor }: { question: Question; editor: FormEditor }) {
  const v = question.validation ?? {};
  const min = Number(v.min ?? 1);
  const max = Number(v.max ?? 5);
  const save = (patch: Record<string, unknown>) => {
    const next: Record<string, unknown> = { min, max, minLabel: v.minLabel, maxLabel: v.maxLabel, ...patch };
    for (const k of ["minLabel", "maxLabel"]) if (!next[k]) delete next[k];
    editor.updateQuestion(question.id, { validation: next });
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-body">
        <Select
          className="w-24"
          aria-label="시작 값"
          value={String(min)}
          onValueChange={(x) => save({ min: Number(x) })}
          options={[0, 1].map((n) => ({ value: String(n), label: n }))}
        />
        부터
        <Select
          className="w-24"
          aria-label="끝 값"
          value={String(max)}
          onValueChange={(x) => save({ max: Number(x) })}
          options={Array.from({ length: 9 }, (_, i) => i + 2).map((n) => ({ value: String(n), label: n }))}
        />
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

/** 파일 업로드 질문 설정: 개수, 크기, 허용 형식. 비워 두면 서버 기본값(1개, 20MB, 문서·이미지·압축 파일) */
function FileEditor({ question, editor }: { question: Question; editor: FormEditor }) {
  const limits = fileLimits(question);
  const save = (patch: Record<string, unknown>) => {
    const next: Record<string, unknown> = { maxFiles: limits.maxFiles, maxSizeMb: limits.maxSizeMb, extensions: limits.extensions ?? undefined, ...patch };
    if (!Array.isArray(next.extensions) || next.extensions.length === 0) delete next.extensions;
    editor.updateQuestion(question.id, { validation: next });
  };
  const sizes = [1, 5, 10, MAX_FILE_MB];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-body">
        파일을 최대
        <Select
          className="w-24"
          aria-label="올릴 수 있는 파일 수"
          value={String(limits.maxFiles)}
          onValueChange={(x) => save({ maxFiles: Number(x) })}
          options={Array.from({ length: MAX_FILES }, (_, i) => i + 1).map((n) => ({ value: String(n), label: `${n}개` }))}
        />
        , 한 파일은
        <Select
          className="w-28"
          aria-label="파일 하나의 최대 크기"
          value={String(limits.maxSizeMb)}
          onValueChange={(x) => save({ maxSizeMb: Number(x) })}
          options={(sizes.includes(limits.maxSizeMb) ? sizes : [...sizes, limits.maxSizeMb].sort((a, b) => a - b)).map((n) => ({ value: String(n), label: `${n}MB` }))}
        />
        까지
      </div>
      <CommitInput
        value={(limits.extensions ?? []).join(", ")}
        placeholder="허용할 형식 (예: pdf, mp3). 비우면 문서·이미지·압축 파일"
        className="h-12 rounded-md border border-border-input bg-surface px-4 text-body focus:border-brand"
        onCommit={(value) =>
          save({
            extensions: value
              .split(/[\s,]+/)
              .map((e) => e.replace(/^\./, "").toLowerCase())
              .filter(Boolean)
              .slice(0, 20),
          })
        }
      />
    </div>
  );
}

/**
 * 피그마 GSM/Question card. 안쪽 40 × 32, 위에 1px 구분선(카드 안쪽 40px 들여)을 그린다.
 * 선택되면 유형 · 제목 칸(연보라 테두리) · 설명 추가 · 선택지 · 아래 복제/삭제 | 필수/더보기.
 */
export function QuestionCard({ question: q, editor, active, onActivate, onOpenLogic }: Props) {
  const { editable } = editor;
  const sortable = useSortable({ id: q.id, disabled: !editable });
  const [showDescription, setShowDescription] = useState(false);
  const style = { transform: CSS.Transform.toString(sortable.transform), transition: sortable.transition };
  const otherSections = editor.sections.filter((x) => x.id !== q.sectionId);

  // 단일 선택: 선택지마다 "이 답이면 ○○ 섹션으로" (뒤 섹션으로만, 서버 규칙 GO_TO_SECTION)
  const laterSections = editor.sections.slice(editor.sections.findIndex((x) => x.id === q.sectionId) + 1);
  const isJumpOf = (choiceId: string) => (r: LogicRule) =>
    r.sourceQuestionId === q.id && r.action === "GO_TO_SECTION" && r.operator === "EQUALS" && r.value === choiceId;
  // 피그마 E4: 더보기의 "답변별로 다음 섹션 정하기"를 눌러야 선택지마다 이동 칸이 나온다 (E5). 이미 규칙이 있으면 늘 보인다
  const [jumpOpen, setJumpOpen] = useState(false);
  const hasJump = !!editor.form?.logic.some((r) => r.sourceQuestionId === q.id && r.action === "GO_TO_SECTION");
  const canJump = q.type === "SINGLE_CHOICE" && laterSections.length > 0;
  const jump =
    canJump && (jumpOpen || hasJump)
      ? {
          options: [
            { value: "none", label: "다음으로" },
            ...laterSections.map((x) => ({ value: String(x.id), label: `섹션 ${editor.sections.indexOf(x) + 1}: ${x.title}` })),
          ],
          valueOf: (choiceId: string) => {
            const rule = editor.form?.logic.find(isJumpOf(choiceId));
            return rule ? String(rule.targetId) : "none";
          },
          onChange: (choiceId: string, value: string) => {
            const rest = (editor.form?.logic ?? []).filter((r) => !isJumpOf(choiceId)(r));
            const next: LogicRule[] =
              value === "none"
                ? rest
                : [...rest, { id: crypto.randomUUID(), sourceQuestionId: q.id, operator: "EQUALS", value: choiceId, action: "GO_TO_SECTION", targetId: Number(value), combine: "AND" }];
            void editor.saveLogic(next);
          },
        }
      : undefined;

  // 선택지 정원: 실명 폼의 선택형 질문만 (서버 규칙). 정원이 없는 폼이면 서버가 빈 목록을 준다
  const capable = editor.editable && CAPACITY_TYPES.includes(q.type) && editor.form?.settings.anonymity === "NAMED" && !editor.form.settings.voteMode;
  const seats = useOptionSeats(editor.form?.id, capable);
  const setCapacity = useSetCapacity(editor.form?.id ?? 0);
  const [capacityResets, setCapacityResets] = useState(0);
  // 피그마에 없는 기능이라 평소에는 숨기고, 더보기의 "선택지 정원 정하기"로 켠다. 이미 정원이 있으면 늘 보인다
  const [capacityOpen, setCapacityOpen] = useState(false);
  const hasSeats = Object.keys(seats.data ?? {}).length > 0;
  // 대기열은 질문 단위로 켜고 끈다. 정원을 정하기 전에는 고른 값을 들고 있는다
  const [waitlistChoice, setWaitlistChoice] = useState(true);
  const waitlist = hasSeats ? Object.values(seats.data!).every((s) => s.waitlist) : waitlistChoice;
  const capacity = capable && (capacityOpen || hasSeats)
    ? {
        seats: seats.data,
        resetKey: capacityResets,
        waitlist,
        onWaitlistChange: (next: boolean) => {
          setWaitlistChoice(next);
          for (const seat of Object.values(seats.data ?? {})) {
            // mutate의 onError는 마지막 호출에만 불려서, 선택지마다 실패를 알리려면 mutateAsync를 쓴다
            void setCapacity
              .mutateAsync({ optionId: seat.optionId, capacity: seat.capacity, waitlist: next })
              .catch((e) => toast(e instanceof ApiError ? e.message : "정원을 저장하지 못했어요"));
          }
        },
        onCommit: (optionId: string, raw: string) => {
          const revert = () => setCapacityResets((n) => n + 1);
          if (raw === "") {
            if (seats.data?.[optionId]) {
              toast("정원은 한 번 정하면 없앨 수 없어요. 숫자를 바꿔 주세요");
              revert();
            }
            return;
          }
          const n = Number(raw);
          if (!Number.isInteger(n) || n < 1 || n > MAX_CAPACITY) {
            toast(`정원은 1명부터 ${MAX_CAPACITY.toLocaleString("ko-KR")}명까지 정할 수 있어요`);
            revert();
            return;
          }
          setCapacity.mutate(
            { optionId, capacity: n, waitlist: seats.data?.[optionId]?.waitlist ?? waitlist },
            {
              onError: (e) => {
                toast(e instanceof ApiError ? e.message : "정원을 저장하지 못했어요");
                revert();
              },
            },
          );
        },
      }
    : undefined;

  const changeType = (type: QuestionType) => editor.updateQuestion(q.id, { type, ...typeChangeFields(type, q.type) });

  return (
    <div
      ref={sortable.setNodeRef}
      style={style}
      id={`question-${q.id}`}
      className={cn("scroll-mt-24", sortable.isDragging && "relative z-10 bg-surface opacity-60")}
    >
      {/* 구분선은 560 폭이고 1px 자리를 차지한다. 카드 테두리 1px만큼 여백을 줄였다 */}
      <span className="mx-5 block h-px bg-border sm:mx-[39px]" aria-hidden />
      <div className="group relative px-5 py-8 sm:px-10">
      {editable && (
        <button
          type="button"
          aria-label="질문 순서 바꾸기"
          className={cn(
            "absolute top-1 left-1/2 -translate-x-1/2 cursor-grab touch-none rounded-md p-1 text-muted opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
        )}
          {...sortable.attributes}
          {...sortable.listeners}
        >
          <GripVertical className="size-4 rotate-90" />
        </button>
      )}

      {active && editable ? (
        <div className="flex flex-col gap-4">
          <Select
            size="sm"
            className="w-40"
            aria-label="질문 유형"
            value={q.type}
            onValueChange={(t) => changeType(t as QuestionType)}
            groups={QUESTION_TYPE_GROUPS.map((g) => ({
              label: g.label,
              options: g.types.map((t) => ({ value: t, label: QUESTION_TYPE_LABEL[t] })),
            }))}
          />

          <div className="flex flex-col gap-1">
            <CommitInput
              required
              value={q.title}
              maxLength={500}
              aria-label="질문 제목"
              placeholder="질문을 입력해 주세요"
              autoFocus
              className="rounded-md border border-brand-subtle bg-surface py-3 pr-4 pl-[19px] text-body font-semibold"
              onCommit={(title) => editor.updateQuestion(q.id, { title })}
            />
            {q.description !== null || showDescription ? (
              <CommitInput
                value={q.description ?? ""}
                maxLength={5000}
                aria-label="질문 설명"
                placeholder="설명"
                autoFocus={showDescription}
                className="mt-1 h-10 rounded-md border border-border-input bg-surface px-4 text-body-small hover:border-border-strong focus:border-brand"
                onCommit={(description) => editor.updateQuestion(q.id, { description: description || null })}
              />
            ) : (
              <button
                type="button"
                onClick={() => setShowDescription(true)}
                className="flex h-10 w-fit items-center gap-2 rounded-md pr-4 text-[14px] leading-5 font-medium text-text hover:bg-disabled"
              >
                <Plus className="size-4" strokeWidth={1.9} />
                설명 추가
              </button>
            )}
          </div>

          {q.type === "GRID" ? (
            <div className="flex flex-col gap-6">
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
              jump={jump}
              capacity={capacity}
            />
          ) : q.type === "SCALE" ? (
            <ScaleEditor question={q} editor={editor} />
          ) : q.type === "FILE" ? (
            <FileEditor question={q} editor={editor} />
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-body-small text-muted">응답자에게는 이렇게 보여요</p>
              <QuestionPreview question={q} disabled />
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button type="button" aria-label="질문 복제" title="복제" className={iconButton} onClick={() => editor.duplicateQuestion(q.id)}>
              <Copy className="size-5" />
            </button>
            <button type="button" aria-label="질문 삭제" title="삭제" className={iconButton} onClick={() => editor.deleteQuestion(q.id)}>
              <Trash className="size-5" />
            </button>
            <span className="h-6 w-px bg-border" aria-hidden />
            <label className="ml-3 flex h-10 cursor-pointer items-center gap-3 text-body-small">
              <Switch checked={q.required} onCheckedChange={(required) => editor.updateQuestion(q.id, { required })} />
              {/* 피그마 글자 칸 폭 25 */}
              <span className="min-w-[25px]">필수</span>
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="질문 더보기" className={cn(iconButton, "data-[state=open]:bg-disabled")}>
                <MoreVertical className="size-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={4} className="w-60">
                {canJump && (
                  <DropdownMenuItem
                    className="gap-2 px-6"
                    onSelect={() => (hasJump ? toast("이동을 정해 둔 선택지가 있어요. 선택지의 이동을 \"다음으로\"로 바꾸면 끌 수 있어요") : setJumpOpen((v) => !v))}
                  >
                    답변별로 다음 섹션 정하기
                    {(jumpOpen || hasJump) && <Check className="ml-auto size-4 text-brand" aria-label="켜짐" />}
                  </DropdownMenuItem>
                )}
                {capable && (
                  <DropdownMenuItem
                    className="gap-2 px-6"
                    onSelect={() => (hasSeats ? toast("정원을 정한 선택지가 있어요. 정원은 한 번 정하면 없앨 수 없어요") : setCapacityOpen((v) => !v))}
                  >
                    선택지 정원 정하기
                    {(capacityOpen || hasSeats) && <Check className="ml-auto size-4 text-brand" aria-label="켜짐" />}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem className="px-6" onSelect={onOpenLogic}>
                  분기 규칙 편집
                </DropdownMenuItem>
                {canShuffle(q.type) && (
                  <DropdownMenuItem className="gap-2 px-6" onSelect={() => editor.updateQuestion(q.id, { shuffleOptions: !q.shuffleOptions })}>
                    선택지 순서 섞기
                    {q.shuffleOptions && <Check className="ml-auto size-4 text-brand" aria-label="켜짐" />}
                  </DropdownMenuItem>
                )}
                {otherSections.length > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <p className="px-6 pt-1 pb-0.5 text-caption text-muted">다른 섹션으로 이동</p>
                    {otherSections.map((x) => (
                      <DropdownMenuItem key={x.id} className="px-6" onSelect={() => editor.moveQuestion(q.id, x.id)}>
                        <span className="truncate">{x.title}</span>
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      ) : (
        <div
          role={editable ? "button" : undefined}
          tabIndex={editable ? 0 : undefined}
          onClick={editable ? onActivate : undefined}
          onKeyDown={(e) => editable && (e.key === "Enter" || e.key === " ") && onActivate()}
          className={cn("flex flex-col gap-4 rounded-md", editable && "cursor-pointer")}
        >
          <div className="flex flex-col gap-1">
            <h3 className="text-h3">
              {q.title}
              {q.required && <span className="ml-1 text-error">*</span>}
            </h3>
            {q.description && <p className="text-body-small text-text-secondary">{q.description}</p>}
          </div>
          <QuestionPreview question={q} />
        </div>
      )}
      </div>
    </div>
  );
}
