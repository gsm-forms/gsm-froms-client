// 서버 API 클라이언트.
// 성공: { data, meta } → data(와 meta)를 돌려준다. 실패: { error: { code, message, details } } → ApiError.
// 세션 쿠키는 HttpOnly라 브라우저가 알아서 보낸다. 쓰기 요청에는 __Host-csrf 쿠키 값을 X-CSRF-Token으로 붙인다.

import { loginUrl } from "./login-url";

const BASE = "/api/v1";

let redirecting = false;
/** 세션이 만료됐거나 없으면 로그인으로 보낸다. 로그인 뒤 지금 보던 주소로 돌아온다 */
function redirectToLogin() {
  if (redirecting || typeof window === "undefined") return;
  redirecting = true;
  const { pathname, search } = window.location;
  window.location.replace(loginUrl(pathname + search));
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Envelope<T, M> = { data: T; meta?: M };

function csrfToken(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(/(?:^|;\s*)__Host-csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /** 수정 충돌 방지용. GET으로 받은 ETag 값 */
  ifMatch?: string;
  /** 그 밖의 요청 헤더 (예: 응답 제출의 Idempotency-Key) */
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export async function apiRaw<T, M = unknown>(
  path: string,
  { method = "GET", body, query, ifMatch, headers: extraHeaders, signal }: Options = {},
): Promise<{ data: T; meta?: M; headers: Headers }> {
  const url = new URL(`${BASE}${path}`, "http://local");
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  const headers: Record<string, string> = { Accept: "application/json" };
  // FormData(파일 올리기)는 브라우저가 경계값이 든 Content-Type을 직접 붙인다
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  // 서버 앞 프록시(압축)가 ETag를 약하게(W/"3") 바꿀 수 있다. 서버는 강한 형식만 받아서 접두사를 뗀다
  if (ifMatch) headers["If-Match"] = ifMatch.replace(/^W\//, "");
  Object.assign(headers, extraHeaders);
  if (method !== "GET") {
    const token = csrfToken();
    if (token) headers["X-CSRF-Token"] = token;
  }

  const res = await fetch(`${url.pathname}${url.search}`, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    credentials: "same-origin",
    signal,
  });

  if (res.status === 204) return { data: undefined as T, headers: res.headers };
  const json = (await res.json().catch(() => null)) as
    | (Envelope<T, M> & { error?: never })
    | { error: { code: string; message: string; details?: unknown } }
    | null;

  if (res.status === 401) redirectToLogin();

  if (!res.ok || !json || "error" in json) {
    const error = json && "error" in json ? json.error : undefined;
    throw new ApiError(
      res.status,
      error?.code ?? "UNKNOWN",
      error?.message ?? "요청을 처리하지 못했어요",
      error?.details,
    );
  }
  return { data: json.data, meta: json.meta, headers: res.headers };
}

export async function api<T>(path: string, options?: Options): Promise<T> {
  return (await apiRaw<T>(path, options)).data;
}
