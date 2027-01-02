"use client";

import { FileText, X } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { checkFile, deleteResponseFile, fileLimits, formatBytes, uploadResponseFile } from "@/lib/response-files";
import type { Question } from "@/lib/form-types";
import { cn } from "@/lib/utils";

type Item = { key: string; fileId?: string; name: string; size?: number; status: "uploading" | "done" | "error"; error?: string };

// 다른 섹션에 갔다 돌아오면 칸이 다시 만들어진다. 값에는 fileId만 있어서 올린 파일의 이름·크기를 기억해 둔다
const uploaded = new Map<string, { name: string; size?: number }>();

// 지금 올리는 중인 파일. 올리는 동안에는 다음·제출을 막는다
const uploading = new Set<string>();
const listeners = new Set<() => void>();

export function useUploading() {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    () => uploading.size > 0,
    () => false,
  );
}

type Props = {
  question: Question;
  /** 올린 파일의 fileId 목록. 제출할 때 이대로 보낸다 */
  value: string[] | undefined;
  onChange: (value: string[] | undefined) => void;
  /** 응답할 폼. 없으면(미리보기) 올리지 않는다 */
  formId?: number;
};

/** 피그마 R18 파일 업로드: 올린 파일 줄 + 끌어다 놓는 칸 */
export function FileField({ question: q, value, onChange, formId }: Props) {
  const limits = fileLimits(q);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  // 처음 열 때 값에 있는 파일(임시저장, 수정)은 이름을 모른다
  const [items, setItems] = useState<Item[]>(() =>
    (value ?? []).map((id) => ({ key: id, fileId: id, name: "올린 파일", ...uploaded.get(id), status: "done" as const })),
  );
  const disabled = formId === undefined;
  // 올리는 동안 파일을 지울 수 있어 늘 지금 목록을 기준으로 바꾼다
  const latest = useRef(items);

  const publish = (change: (current: Item[]) => Item[]) => {
    const next = change(latest.current);
    latest.current.forEach((i) => uploading.delete(i.key));
    next.forEach((i) => i.status === "uploading" && uploading.add(i.key));
    listeners.forEach((notify) => notify());
    latest.current = next;
    setItems(next);
    const ids = next.filter((i) => i.status === "done" && i.fileId).map((i) => i.fileId!);
    onChange(ids.length ? ids : undefined);
  };

  const add = async (files: File[]) => {
    if (disabled || files.length === 0) return;
    const single = limits.maxFiles === 1;
    for (const file of files) {
      const done = latest.current.filter((i) => i.status !== "error");
      const key = crypto.randomUUID();
      const problem = checkFile(file, limits) ?? (!single && done.length >= limits.maxFiles ? `파일은 ${limits.maxFiles}개까지 올릴 수 있어요.` : null);
      if (problem) {
        publish((current) => [...current, { key, name: file.name, size: file.size, status: "error", error: problem }]);
        continue;
      }
      // 하나만 받는 질문에서 이전 파일은 새 파일을 다 올린 뒤에 뺀다. 실패하면 그대로 남는다
      publish((current) => [...(single ? current.filter((i) => i.status !== "uploading") : current), { key, name: file.name, size: file.size, status: "uploading" }]);
      try {
        const saved = await uploadResponseFile(formId!, q.id, file);
        uploaded.set(saved.fileId, { name: saved.name, size: saved.size });
        publish((current) => {
          // 올리는 동안 지웠거나 다른 파일을 골랐다
          if (!current.some((i) => i.key === key)) return current;
          return (single ? current.filter((i) => i.key === key || i.status === "error") : current).map((i) =>
            i.key === key ? { ...i, fileId: saved.fileId, name: saved.name, size: saved.size, status: "done" as const } : i,
          );
        });
      } catch (e) {
        const error = e instanceof ApiError ? e.message : "파일을 올리지 못했어요.";
        publish((current) => current.map((i) => (i.key === key ? { ...i, status: "error" as const, error } : i)));
      }
    }
  };

  const remove = (item: Item) => {
    publish((current) => current.filter((i) => i.key !== item.key));
    // 서버에 올라가 있던 파일은 지운다. 이미 제출에 붙은 파일은 못 지우므로 실패해도 목록에서만 뺀다
    if (item.fileId) void deleteResponseFile(item.fileId).catch(() => undefined);
  };

  const accept = limits.extensions?.map((e) => `.${e}`).join(",");
  const hint = [
    limits.extensions ? limits.extensions.join(", ") : null,
    `${limits.maxSizeMb}MB 이하`,
    limits.maxFiles > 1 ? `최대 ${limits.maxFiles}개` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.key}
          className={cn(
            "flex items-center gap-4 rounded-lg border bg-surface px-4 py-3",
            item.status === "error" ? "border-error" : "border-border",
          )}
        >
          <FileText className="size-5 shrink-0 text-text-secondary" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-body-small font-medium">{item.name}</p>
            <p className={cn("text-body-small", item.status === "error" ? "text-error" : "text-text-secondary")}>
              {item.status === "uploading" ? "올리는 중…" : item.status === "error" ? item.error : item.size ? `${formatBytes(item.size)} · 올렸어요` : "올렸어요"}
            </p>
          </div>
          <button type="button" aria-label={`${item.name} 지우기`} onClick={() => remove(item)} className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-disabled">
            <X className="size-5" />
          </button>
        </div>
      ))}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void add([...e.dataTransfer.files]);
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-8 text-center",
          over ? "border-brand bg-tint" : "border-border-strong bg-canvas",
        )}
      >
        <p className="text-body-small font-medium">{disabled ? "미리보기에서는 파일을 올릴 수 없어요" : "파일을 끌어다 놓거나 골라 주세요"}</p>
        <input
          ref={input}
          type="file"
          hidden
          multiple={limits.maxFiles > 1}
          accept={accept}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            void add(files);
          }}
        />
        <Button type="button" variant="secondary" size="sm" disabled={disabled} onClick={() => input.current?.click()}>
          파일 고르기
        </Button>
        <p className="text-caption text-text-secondary">{hint}</p>
      </div>
    </div>
  );
}
