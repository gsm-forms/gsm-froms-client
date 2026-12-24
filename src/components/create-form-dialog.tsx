"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { FORM_TEMPLATES, type FormTemplate } from "@/lib/form-templates";
import { useCreateForm, useCreateFromTemplate } from "@/lib/forms";

const BLANK_TITLE = "제목 없는 폼";

const message = (e: unknown) => (e instanceof ApiError ? e.message : "폼을 만들지 못했어요");

/** 빈 폼을 만들고 편집기로 간다. 홈의 "빈 폼 만들기" 버튼과 새 폼 만들기 창이 같이 쓴다 */
export function useStartBlankForm() {
  const router = useRouter();
  const create = useCreateForm();
  return {
    pending: create.isPending,
    start: async () => {
      try {
        const form = await create.mutateAsync({ title: BLANK_TITLE });
        router.push(`/forms/${form.id}`);
        return true;
      } catch (e) {
        toast(message(e));
        return false;
      }
    },
  };
}

/** 피그마 O19 새 폼 만들기: 빈 폼 + 기본 템플릿 (내 템플릿은 서버 API가 생기면 붙인다) */
export function CreateFormDialog({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const blank = useStartBlankForm();
  const fromTemplate = useCreateFromTemplate();
  const busy = blank.pending || fromTemplate.isPending;

  const pickTemplate = async (template: FormTemplate) => {
    try {
      const form = await fromTemplate.mutateAsync(template);
      setOpen(false);
      router.push(`/forms/${form.id}`);
    } catch (e) {
      toast(message(e));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-[640px] p-6" aria-busy={busy}>
        <DialogTitle className="h-10 leading-10">새 폼 만들기</DialogTitle>
        <DialogDescription className="sr-only">빈 폼이나 기본 템플릿으로 시작해요</DialogDescription>

        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            if (await blank.start()) setOpen(false);
          }}
          className="mt-4 flex w-full items-center gap-4 rounded-xl border border-border p-4 text-left hover:border-border-strong hover:bg-canvas disabled:opacity-60"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-neutral-bg">
            <Plus className="size-5" />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-body font-semibold">빈 폼</span>
            <span className="text-body-small text-text-secondary">질문 없이 처음부터 만들어요.</span>
          </span>
        </button>

        <h3 className="mt-6 mb-3 text-label">기본 템플릿</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {FORM_TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={busy}
              onClick={() => pickTemplate(t)}
              className="flex flex-col gap-0.5 rounded-xl border border-border p-4 text-left hover:border-border-strong hover:bg-canvas disabled:opacity-60"
            >
              <span className="text-body font-semibold">{t.title}</span>
              <span className="text-body-small text-text-secondary">
                질문 {t.questions.length}개 · {t.hint}
              </span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
