import { api } from "./api";
import type { Question } from "./form-types";

const MIB = 1024 * 1024;
export const MAX_FILE_MB = 20;
export const MAX_FILES = 10;
// 서버가 질문에 허용 형식이 없을 때 받는 형식 (files.rules.ts DEFAULT_EXTENSIONS)
export const DEFAULT_EXTENSIONS = "jpg jpeg png gif webp heic pdf txt csv zip doc docx xls xlsx ppt pptx hwp hwpx".split(" ");

export type FileLimits = { maxFiles: number; maxSizeMb: number; extensions: string[] | null };

/** FILE 질문의 제한. 서버가 비워 두면 1개, 20MB, 기본 형식 */
export function fileLimits(q: Pick<Question, "validation">): FileLimits {
  const v = q.validation ?? {};
  const list = Array.isArray(v.extensions) ? (v.extensions as unknown[]).map((e) => String(e).replace(/^\./, "").toLowerCase()).filter(Boolean) : [];
  return {
    maxFiles: typeof v.maxFiles === "number" ? v.maxFiles : 1,
    maxSizeMb: typeof v.maxSizeMb === "number" ? v.maxSizeMb : MAX_FILE_MB,
    extensions: list.length ? list : null,
  };
}

const extensionOf = (name: string) => (name.includes(".") ? name.split(".").pop()!.toLowerCase() : "");

/** 올리기 전에 서버와 같은 규칙으로 걸러 낸다. 문제가 없으면 null */
export function checkFile(file: { name: string; size: number }, limits: FileLimits): string | null {
  const allowed = limits.extensions ?? DEFAULT_EXTENSIONS;
  if (!file.size) return "빈 파일은 올릴 수 없어요.";
  if (!allowed.includes(extensionOf(file.name))) return `올릴 수 없는 파일이에요. (${allowed.join(", ")})`;
  if (file.size > limits.maxSizeMb * MIB) return `파일은 ${limits.maxSizeMb}MB까지 올릴 수 있어요.`;
  return null;
}

export function formatBytes(size: number): string {
  if (size >= MIB) return `${(size / MIB).toFixed(1).replace(/\.0$/, "")}MB`;
  return `${Math.max(1, Math.round(size / 1024))}KB`;
}

export type UploadedResponseFile = { fileId: string; name: string; size: number };

/** 제출하기 전에 파일을 먼저 올린다. 제출할 때 fileId를 답으로 보내야 응답에 붙는다 */
export function uploadResponseFile(formId: number, questionId: number, file: File) {
  const body = new FormData();
  body.append("questionId", String(questionId));
  body.append("file", file);
  return api<UploadedResponseFile>(`/forms/${formId}/respond/files`, { method: "POST", body });
}

/** 올리고 아직 제출하지 않은 파일을 지운다 */
export const deleteResponseFile = (fileId: string) => api<void>(`/files/${fileId}`, { method: "DELETE" });
