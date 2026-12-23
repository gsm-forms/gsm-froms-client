"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { useCreateForm } from "@/lib/forms";

// 서버의 createFormSchema와 같은 제한: 공백 제거 후 1~120자
const schema = z.object({
  title: z.string().trim().min(1, "제목을 입력해 주세요").max(120, "제목은 120자까지예요"),
});
type Values = z.infer<typeof schema>;

export function CreateFormDialog({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const create = useCreateForm();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const form = await create.mutateAsync(values);
      setOpen(false);
      reset();
      router.push(`/forms/${form.id}`);
    } catch {
      // 오류 문구는 create.error로 아래에 보여준다
    }
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          reset();
          create.reset();
        }
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-6">
          <div className="space-y-2">
            <DialogTitle>새 폼 만들기</DialogTitle>
            <DialogDescription>폼 제목을 입력해 주세요. 나중에 바꿀 수 있어요.</DialogDescription>
          </div>
          <div className="space-y-2">
            <Input
              placeholder="예: 2학년 현장체험학습 신청"
              autoFocus
              invalid={!!errors.title}
              {...register("title")}
            />
            {errors.title && <p className="text-caption text-error">{errors.title.message}</p>}
            {create.error && (
              <p className="text-caption text-error">
                {create.error instanceof ApiError ? create.error.message : "폼을 만들지 못했어요"}
              </p>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                취소
              </Button>
            </DialogClose>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? "만드는 중…" : "만들기"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
