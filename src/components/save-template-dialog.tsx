"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { useSaveTemplate } from "@/lib/copy-form";

/** 피그마 O15 템플릿으로 저장. 닫으면 안쪽이 지워져서 열 때마다 이름이 폼 제목으로 돌아온다 */
export function SaveTemplateDialog(props: {
  formId: number;
  defaultName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-[480px]">
        <TemplateForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function TemplateForm({ formId, defaultName, onOpenChange }: { formId: number; defaultName: string; onOpenChange: (open: boolean) => void }) {
  const save = useSaveTemplate();
  const [name, setName] = useState(defaultName);
  const trimmed = name.trim();

  const submit = async () => {
    if (!trimmed || save.isPending) return;
    try {
      await save.mutateAsync({ formId, name: trimmed });
      onOpenChange(false);
      toast("템플릿으로 저장했어요");
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "템플릿을 저장하지 못했어요");
    }
  };

  return (
    <div aria-busy={save.isPending}>
        <DialogTitle className="h-10 leading-10">템플릿으로 저장</DialogTitle>
        <DialogDescription className="sr-only">질문과 섹션을 템플릿으로 저장해요</DialogDescription>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label htmlFor="template-name" className="mb-2 block text-label">
            템플릿 이름
          </label>
          <Input id="template-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} autoFocus />
          <p className="mt-2 text-body-small text-text-secondary">질문과 섹션만 저장돼요.</p>
          <div className="mt-6 flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={save.isPending}>
                취소
              </Button>
            </DialogClose>
            <Button type="submit" disabled={!trimmed || save.isPending}>
              {save.isPending ? "저장하는 중…" : "저장"}
            </Button>
          </div>
        </form>
    </div>
  );
}
