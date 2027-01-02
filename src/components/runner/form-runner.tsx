"use client";

import { Bell, ChevronDown, CloudCheck, CloudOff, LogOut } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Logo } from "@/components/logo";
import { NotificationSettingsDialog } from "@/components/notification-settings-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  collectAnswers,
  formatAnswer,
  nextSectionIndex,
  validateSection,
  visibleQuestions,
  type AnswerValue,
  type Answers,
} from "@/lib/answers";
import { useLogout, useMe, type Profile } from "@/lib/auth";
import { formatDateTimeWeek } from "@/lib/format";
import type { Anonymity, LogicRule, Question, Section } from "@/lib/form-types";
import { ReportDialog } from "@/components/report-dialog";
import { useConfirm } from "@/components/confirm-provider";
import { clearDraft, draftKey, loadDraft, saveDraft } from "@/lib/draft";
import { CAPACITY_TYPES, useOptionSeats } from "@/lib/capacity";
import { useUploading } from "./file-field";
import { QuestionField } from "./question-field";

export type RunnerForm = {
  formId?: number;
  kind?: "SURVEY" | "APPLICATION";
  title: string;
  coverUrl?: string | null;
  cover?: { fileId: string; url: string } | null;
  description: string | null;
  sections: Section[];
  questions: Question[];
  logic: LogicRule[];
  anonymity?: Anonymity;
  allowEdit?: boolean;
  closeAt?: string | null;
};

type Props = {
  form: RunnerForm;
  mode: "respond" | "preview";
  /** 제출. 실패하면 던진다 (오류 문구는 submitError로 보여 준다) */
  onSubmit?: (answers: Record<string, AnswerValue>) => Promise<{ submittedAt?: string; receipt?: string; editableUntil?: string | null } | void>;
  submitError?: string | null;
  /** 상단 바 오른쪽에 둘 것 (예: 미리보기 안내) */
  topRight?: ReactNode;
  /** 제출 뒤 화면에 보일 안내 */
  doneNote?: string;
  /** 내 답변을 고칠 때 미리 채워 둘 값. 주면 소개 화면 없이 바로 질문부터 시작한다 */
  initialAnswers?: Answers;
};

type Phase = "intro" | "fill" | "review" | "done";

const ANONYMITY_LABEL: Record<Anonymity, string> = { NAMED: "실명", CREATOR_ANONYMOUS: "제작자에게 익명", UNLINKED: "익명" };

const whoLabel = (me: Profile | undefined) => [me?.studentNumber, me?.name].filter(Boolean).join(" ");

function anonymityNote(anonymity: Anonymity | undefined, me: Profile | undefined) {
  if (anonymity === "CREATOR_ANONYMOUS") return "제작자에게는 응답자가 보이지 않아요.";
  if (anonymity === "UNLINKED") return "응답과 계정은 연결되지 않아요.";
  return "이름과 학번이 만든 사람에게 보여요.";
}

/** 브라우저가 네트워크에 붙어 있는지. 서버 렌더에서는 붙어 있다고 본다 */
function useOnline() {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener("online", notify);
      window.addEventListener("offline", notify);
      return () => {
        window.removeEventListener("online", notify);
        window.removeEventListener("offline", notify);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

/** 피그마 R1~R5 상단: 로고 | 폼 제목 ........ 학번 이름 ▾ */
/** 피그마 R2·R7 제목 옆 저장 표시. 답변은 이 기기에 저장된다 */
function SaveBadge({ offline }: { offline: boolean }) {
  const Icon = offline ? CloudOff : CloudCheck;
  return (
    <span role="status" className={`flex shrink-0 items-center gap-1 whitespace-nowrap text-caption ${offline ? "text-warning" : "text-text-secondary"}`}>
      <Icon className="size-5" aria-hidden />
      <span className="max-sm:sr-only">이 기기에 </span>저장됨
    </span>
  );
}

export function RunnerHeader({ title, topRight, saved }: { title: string; topRight?: ReactNode; saved?: "saved" | "offline" }) {
  const { data: me } = useMe();
  const logout = useLogout();
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-[1248px] items-center gap-4 px-6 max-sm:gap-2 max-sm:px-4">
        <Link href="/" aria-label="홈으로" className="shrink-0">
          <Logo className="whitespace-nowrap" />
        </Link>
        {title && <span className="hidden h-5 w-px bg-border sm:block" />}
        <span className="min-w-0 truncate text-body-small max-sm:hidden">{title}</span>
        {saved && <SaveBadge offline={saved === "offline"} />}
        <span className="flex-1" />
        {topRight}
        {me && (
          <DropdownMenu>
            <DropdownMenuTrigger className="group flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 text-body-small text-text-secondary outline-none hover:text-text">
              {whoLabel(me)}
              <ChevronDown className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[240px]">
              <div className="px-3 py-2">
                <p className="text-label">{me.name ?? "이름 없음"}</p>
                {me.grade && me.classNum && me.studentNumber && (
                  <p className="mt-0.5 text-caption text-text-secondary">
                    {me.grade}학년 {me.classNum}반 {me.studentNumber % 100}번
                  </p>
                )}
              </div>
              <DropdownMenuSeparator className="my-1" />
              <DropdownMenuItem className="gap-2" onSelect={() => setSettingsOpen(true)}>
                <Bell className="size-4" />
                알림 설정
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2" onSelect={() => logout.mutate()}>
                <LogOut className="size-4" />
                로그아웃
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <NotificationSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </header>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-border bg-surface px-5 py-8 sm:px-10 sm:py-10 ${className}`}>{children}</div>;
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:gap-6">
      <dt className="shrink-0 sm:w-[112px] text-body-small text-text-secondary">{label}</dt>
      <dd className="min-w-0 text-body-small font-medium">{children}</dd>
    </div>
  );
}

/** 피그마 R8·R13~R16: 응답할 수 없는 폼 안내. 로고 + 제목 + 안내 + 버튼, 화면 가운데 */
export function StatusNotice({
  headerTitle = "",
  title,
  body,
  extra,
  action,
}: {
  headerTitle?: string;
  title: string;
  body?: string;
  /** 안내와 버튼 사이에 넣을 내용 (예: 폼 이름과 공개 시점) */
  extra?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-canvas">
      <RunnerHeader title={headerTitle} />
      <main className="mx-auto grid min-h-[calc(100dvh-65px)] max-w-[592px] place-items-center px-4 pb-16">
        <Card className="w-full text-center">
          <Image src="/logo-mark.png" alt="" width={48} height={48} className="mx-auto" />
          <h1 className="mt-6 text-h1">{title}</h1>
          {body && <p className="mt-2 text-body-small text-text-secondary">{body}</p>}
          {extra}
          <div className="mt-6 flex justify-center gap-2">
            {action ?? (
              <Button asChild>
                <Link href="/">홈으로</Link>
              </Button>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
}

export function FormRunner({ form, mode, onSubmit, submitError, topRight, doneNote, initialAnswers }: Props) {
  const sections = useMemo(() => [...form.sections].sort((a, b) => a.order - b.order), [form.sections]);
  const { data: me } = useMe();
  const [answers, setAnswers] = useState<Answers>(initialAnswers ?? {});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const online = useOnline();
  const uploading = useUploading();
  const [phase, setPhase] = useState<Phase>(mode === "preview" || initialAnswers ? "fill" : "intro");
  const confirm = useConfirm();
  const [reportOpen, setReportOpen] = useState(false);
  const fileQuestionIds = form.questions.filter((q) => q.type === "FILE").map((q) => q.id);
  // 임시 저장: 응답할 때만, 이 브라우저에만 (src/lib/draft.ts). 지우면 화면을 다시 그리도록 숫자를 올린다
  const [draftTick, setDraftTick] = useState(0);
  const key = mode === "respond" && form.formId && me?.studentNumber && !initialAnswers ? draftKey(form.formId, me.studentNumber) : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const draft = useMemo(() => (key ? loadDraft(key, fileQuestionIds) : null), [key, phase, draftTick]);
  // 이어서 작성할 때 지워진 파일이 있던 질문. 다시 올릴 때까지 알려 준다
  const [expiredFiles, setExpiredFiles] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [receiptInfo, setReceiptInfo] = useState<{ receipt?: string; editableUntil?: string | null }>({});
  const application = form.kind === "APPLICATION";
  // 선택지 정원 현황. 정원은 실명 폼의 선택형 질문에만 있고, 못 불러와도 응답은 할 수 있다
  const hasLimitable = form.questions.some((q) => CAPACITY_TYPES.includes(q.type));
  const { data: seats } = useOptionSeats(form.formId, mode === "respond" && hasLimitable && form.anonymity === "NAMED");

  const section = sections[index];
  const sectionQuestions = (s: Section) =>
    form.questions.filter((q) => q.sectionId === s.id).sort((a, b) => a.order - b.order);
  const visibleIn = (s: Section) => visibleQuestions(sectionQuestions(s), form.logic, answers);
  const shown = section ? visibleIn(section) : [];
  const next = section ? nextSectionIndex(sections, index, shown, form.logic, answers) : 0;
  const isLast = next >= sections.length;
  // 앞 섹션에서 보인 질문 수만큼 이어서 번호를 매긴다
  const numberOffset = history.reduce((sum, i) => sum + visibleIn(sections[i]).length, 0);
  const questionCount = form.questions.length;

  const setAnswer = (q: Question, value: AnswerValue | undefined) => {
    // 파일 업로드는 나중에 끝난다. 그사이 쓴 답이 되돌아가지 않게 지금 값을 기준으로 바꾼다
    setAnswers((current) => {
      const nextAnswers = { ...current, [q.id]: value };
      if (key) saveDraft(key, nextAnswers, fileQuestionIds);
      return nextAnswers;
    });
    setErrors((e) => {
      if (!(q.id in e)) return e;
      const rest = { ...e };
      delete rest[q.id];
      return rest;
    });
  };

  const top = () => window.scrollTo({ top: 0 });

  const go = () => {
    const found = validateSection(shown, answers);
    setErrors(found);
    const first = shown.find((q) => found[q.id]);
    if (first) {
      document.getElementById(`q-${first.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!isLast) {
      setHistory((h) => [...h, index]);
      setIndex(next);
      top();
      return;
    }
    // 마지막 섹션까지 왔으면 제출 전에 한 번 더 보여 준다
    setHistory((h) => [...h, index]);
    setPhase("review");
    top();
  };

  const back = () => {
    setErrors({});
    if (phase === "review") setPhase("fill");
    setIndex(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    top();
  };

  const editSection = (i: number) => {
    setErrors({});
    setHistory(history.slice(0, history.indexOf(i)));
    setIndex(i);
    setPhase("fill");
    top();
  };

  const submit = async () => {
    // 지나온 섹션들의 보이는 질문만 보낸다
    const visible = history.flatMap((i) => visibleIn(sections[i]));
    setSubmitting(true);
    try {
      const receipt = await onSubmit?.(collectAnswers(visible, answers));
      if (key) clearDraft(key);
      setSubmittedAt((receipt && receipt.submittedAt) || new Date().toISOString());
      if (receipt) setReceiptInfo({ receipt: receipt.receipt, editableUntil: receipt.editableUntil });
      setPhase("done");
      top();
    } catch {
      // 오류 문구는 부모가 submitError로 내려 준다
    } finally {
      setSubmitting(false);
    }
  };

  const restart = () => {
    setAnswers({});
    setErrors({});
    setHistory([]);
    setIndex(0);
    setPhase("fill");
    top();
  };

  const errorBox = submitError && (
    <p role="alert" className="mt-6 rounded-md bg-error-bg px-4 py-3 text-body-small text-error">
      {submitError}
    </p>
  );

  return (
    <div className="min-h-dvh bg-canvas pb-[calc(7rem+env(safe-area-inset-bottom))]">
      {mode === "preview" ? (
        // 피그마 T1: 회색 띠. 미리보기라는 것과 테스트 응답이 결과에 안 들어간다는 것을 알린다
        <header className="bg-neutral-bg">
          <div className="mx-auto flex h-16 max-w-[1248px] items-center gap-3 px-6">
            <span className="text-label">미리보기</span>
            <span className="min-w-0 flex-1 truncate text-body-small text-text-secondary">테스트 응답은 결과에 들어가지 않아요.</span>
            {topRight}
          </div>
        </header>
      ) : (
        <RunnerHeader
          title={form.title}
          topRight={topRight}
          saved={mode === "respond" && phase === "fill" ? (!online ? "offline" : Object.keys(answers).length > 0 ? "saved" : undefined) : undefined}
        />
      )}

      <main className="mx-auto mt-4 max-w-[752px] px-4 sm:mt-6">
        {!section ? (
          <p className="py-20 text-center text-body-small text-muted">이 폼에는 아직 질문이 없어요</p>
        ) : phase === "intro" ? (
          <>
            <Card>
              <div
                className="h-28 rounded-lg bg-linear-to-br bg-cover bg-center sm:h-40 from-tint to-[#ffe4d6]"
                style={form.cover?.url ?? form.coverUrl ? { backgroundImage: `url("${form.cover?.url ?? form.coverUrl}")` } : undefined}
                aria-hidden
              />
              <p className="mt-8 text-caption text-text-secondary">
                {mode === "preview" ? "미리보기" : form.closeAt ? `${formatDateTimeWeek(form.closeAt)} 마감` : `질문 ${questionCount}개`}
              </p>
              <h1 className="mt-2 text-h1">{form.title}</h1>
              {form.description && <p className="mt-2 whitespace-pre-wrap text-body text-text-secondary">{form.description}</p>}
              <hr className="mt-10 border-border" />
              <dl className="space-y-5 py-8">
                {form.closeAt && <InfoRow label="마감">{formatDateTimeWeek(form.closeAt)}</InfoRow>}
                <InfoRow label="예상 시간">
                  약 {Math.max(1, Math.ceil(questionCount / 6))}분, 질문 {questionCount}개
                </InfoRow>
              </dl>
              {me && (
                <>
                  <hr className="border-border" />
                  <h2 className="mt-8 text-h3">이 계정으로 응답해요</h2>
                  <div className="mt-4 flex items-center gap-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral-bg text-label text-text-secondary">{me.name?.[0] ?? "?"}</span>
                    <div>
                      <p className="text-body font-medium">{whoLabel(me)}</p>
                      <p className="text-body-small text-text-secondary">{anonymityNote(form.anonymity, me)}</p>
                    </div>
                  </div>
                </>
              )}
            </Card>
            {draft && key && (
              <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-label">작성하던 답변이 있어요</p>
                  <p className="text-body-small text-text-secondary">{formatDateTimeWeek(draft.savedAt).replace(/ \([^)]\)/, "")}에 저장됐어요.</p>
                  {draft.expired.length > 0 && <p className="text-body-small text-warning">올린 지 하루가 지난 파일은 지워졌어요. 다시 올려 주세요.</p>}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      const ok = await confirm({
                        title: "작성하던 답변을 지울까요?",
                        description: "저장된 답변이 지워지고 되돌릴 수 없어요.",
                        confirmLabel: "삭제하기",
                        danger: true,
                      });
                      if (!ok) return;
                      clearDraft(key);
                      setDraftTick((n) => n + 1);
                      setPhase("fill");
                    }}
                  >
                    처음부터 다시
                  </Button>
                  <Button
                    onClick={() => {
                      setAnswers(draft.answers);
                      setExpiredFiles(draft.expired);
                      setPhase("fill");
                    }}
                  >
                    이어서 작성
                  </Button>
                </div>
              </div>
            )}
            {!draft && (
              <div className="mt-4 flex justify-end">
                <Button size="lg" onClick={() => setPhase("fill")}>
                  시작하기
                </Button>
              </div>
            )}
            {mode === "respond" && form.formId && (
              <div className="mt-4 flex justify-center">
                <Button variant="secondary" size="sm" onClick={() => setReportOpen(true)}>
                  이 폼 신고하기
                </Button>
                <ReportDialog formId={form.formId} open={reportOpen} onOpenChange={setReportOpen} />
              </div>
            )}
          </>
        ) : phase === "fill" ? (
          <Card>
            <p className="text-caption text-text-secondary">
              섹션 {index + 1} / {sections.length}
            </p>
            <h2 className="mt-2 text-h2">{section.title}</h2>
            {section.description && <p className="mt-2 text-body-small text-text-secondary">{section.description}</p>}
            <hr className="mt-8 border-border" />
            {!online && (
              // 피그마 R7. 자동 저장은 하지 않으므로 "다시 제출"로 안내한다
              <div role="status" className="mt-6 rounded-lg bg-warning-bg px-4 py-4 text-body-small text-warning">
                <p className="font-semibold">네트워크 연결이 끊어졌어요.</p>
                <p>연결되면 다시 제출할 수 있어요.</p>
              </div>
            )}
            <div>
              {shown.map((q, i) => (
                <QuestionField key={q.id} question={q} seats={seats} formId={mode === "respond" ? form.formId : undefined} number={numberOffset + i + 1} value={answers[q.id]} error={errors[q.id] ?? (expiredFiles.includes(q.id) && !answers[q.id] ? "파일이 지워졌어요. 다시 올려 주세요" : undefined)} onChange={(v) => setAnswer(q, v)} />
              ))}
            </div>
            {errorBox}
          </Card>
        ) : phase === "review" ? (
          <Card>
            <p className="text-caption text-text-secondary">{form.title}</p>
            <h1 className="mt-2 text-h1">제출 전에 확인해 주세요</h1>
            <p className="mt-2 text-body text-text-secondary">
              {form.anonymity === "NAMED" || !form.anonymity ? `${whoLabel(me)} 이름으로 제출돼요.` : `${ANONYMITY_LABEL[form.anonymity]}으로 제출돼요. ${anonymityNote(form.anonymity, me)}`}
            </p>
            <hr className="mt-8 border-border" />
            {sections.map((s, i) => {
              const visited = history.includes(i);
              const qs = visited ? visibleIn(s) : [];
              return (
                <section key={s.id} className="border-b border-border py-8 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className={`flex gap-3 text-h3 ${visited ? "" : "text-text-secondary"}`}>
                      <span className="text-text-secondary">{i + 1}</span>
                      {s.title}
                    </h2>
                    {visited && (
                      <Button variant="secondary" size="sm" onClick={() => editSection(i)}>
                        수정
                      </Button>
                    )}
                  </div>
                  {visited ? (
                    <dl className="mt-4 space-y-4 pl-7">
                      {qs.map((q) => (
                        <div key={q.id}>
                          <dt className="text-caption text-text-secondary">{q.title}</dt>
                          <dd className="mt-1 whitespace-pre-wrap text-body font-medium">{formatAnswer(q, answers[q.id])}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="mt-3 pl-7 text-body-small text-text-secondary">답에 따라 건너뛴 섹션이에요.</p>
                  )}
                </section>
              );
            })}
            {errorBox}
          </Card>
        ) : (
          <div className="mx-auto mt-10 max-w-[560px] sm:mt-[216px]">
            <Card className="text-center">
              <Image src="/logo-mark.png" alt="" width={48} height={48} className="mx-auto" />
              <h1 className="mt-6 text-h1">{mode === "preview" ? "여기까지가 응답자가 보는 화면이에요" : application ? "신청이 접수됐어요" : "제출했어요"}</h1>
              <p className="mt-2 text-body-small text-text-secondary">
                {mode === "preview" ? "미리보기라서 아무것도 제출되지 않았어요" : (doneNote ?? (application ? "홈의 참여한 폼에서 다시 볼 수 있어요." : "답변은 만든 사람에게 바로 전달됐어요."))}
              </p>
              {mode === "respond" && (
                <dl className="mt-6 space-y-3 rounded-lg bg-neutral-bg px-4 py-4 text-left sm:px-5">
                  <div className="flex justify-between gap-4">
                    <dt className="text-body-small text-text-secondary">폼</dt>
                    <dd className="text-body-small font-medium">{form.title}</dd>
                  </div>
                  {application && receiptInfo.receipt && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-body-small text-text-secondary">접수 번호</dt>
                      <dd className="text-body-small font-medium">{receiptInfo.receipt}</dd>
                    </div>
                  )}
                  {submittedAt && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-body-small text-text-secondary">{application ? "접수 시각" : "제출 시각"}</dt>
                      <dd className="text-body-small font-medium">{formatDateTimeWeek(submittedAt)}</dd>
                    </div>
                  )}
                  {application && receiptInfo.editableUntil && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-body-small text-text-secondary">수정·취소 가능</dt>
                      <dd className="text-body-small font-medium">{formatDateTimeWeek(receiptInfo.editableUntil).replace(/(\d\d:\d\d)$/, "$1까지")}</dd>
                    </div>
                  )}
                  {!application && form.anonymity && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-body-small text-text-secondary">제출 방식</dt>
                      <dd className="text-body-small font-medium">
                        {ANONYMITY_LABEL[form.anonymity]}
                        {form.anonymity === "NAMED" && me && ` (${whoLabel(me)})`}
                      </dd>
                    </div>
                  )}
                  {!application && form.allowEdit && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-body-small text-text-secondary">수정 가능</dt>
                      <dd className="text-body-small font-medium">마감 전까지</dd>
                    </div>
                  )}
                </dl>
              )}
              <div className="mt-6 flex justify-center gap-2">
                {mode === "preview" ? (
                  <Button variant="secondary" onClick={restart}>
                    처음부터 다시 보기
                  </Button>
                ) : (
                  application && form.formId ? (
                    <>
                      <Button asChild>
                        <Link href={`/forms/${form.formId}/submission`}>신청 내역 보기</Link>
                      </Button>
                      <Button asChild variant="secondary">
                        <Link href={`/forms/${form.formId}/respond?edit=1`}>내용 수정</Link>
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button asChild>
                        <Link href="/">홈으로</Link>
                      </Button>
                      {form.formId && (
                        <Button asChild variant="secondary">
                          <Link href={`/forms/${form.formId}/submission`}>내 제출 보기</Link>
                        </Button>
                      )}
                    </>
                  )
                )}
              </div>
            </Card>
          </div>
        )}
      </main>

      {(phase === "fill" || phase === "review") && section && (
        <footer className="fixed inset-x-0 bottom-0 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex h-20 max-w-[752px] items-center gap-3 px-4 sm:gap-6">
            <div className="min-w-0 flex-1">
              <p className="truncate text-caption font-medium">
                {phase === "review" ? "모든 섹션을 작성했어요" : `${index + 1}/${sections.length} ${section.title}`}
              </p>
              <div className="mt-2 h-1 rounded-full bg-disabled">
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${phase === "review" ? 100 : ((index + 1) / sections.length) * 100}%` }}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" disabled={history.length === 0 || submitting || uploading} onClick={back}>
                이전
              </Button>
              {phase === "review" ? (
                <Button disabled={submitting || uploading} onClick={submit}>
                  {submitting ? "제출 중…" : uploading ? "파일 올리는 중…" : "제출하기"}
                </Button>
              ) : (
                <Button disabled={uploading} onClick={go}>
                  {uploading ? "파일 올리는 중…" : "다음"}
                </Button>
              )}
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
