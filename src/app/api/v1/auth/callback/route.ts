import type { NextRequest } from "next/server";

/**
 * 로그인 callback을 서버로 넘기는 프록시.
 * 서버가 DataGSM에 토큰을 요청하다 시간 초과가 나면 502 UPSTREAM_ERROR를 JSON으로 돌려주는데,
 * 사용자가 그 JSON 화면을 그대로 보게 되므로 여기서 한 번 더 시도하고, 그래도 안 되면 로그인 화면으로 보낸다.
 * 성공하면 서버의 응답(리다이렉트와 세션 쿠키)을 그대로 돌려준다.
 */
const API_URL = process.env.API_URL ?? "http://localhost:4000";
const RETRIES = 2;
const RETRY_DELAY_MS = 600;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function callUpstream(request: NextRequest): Promise<Response> {
  const url = new URL("/api/v1/auth/callback", API_URL);
  url.search = request.nextUrl.search;
  return fetch(url, {
    headers: { cookie: request.headers.get("cookie") ?? "", "user-agent": request.headers.get("user-agent") ?? "" },
    redirect: "manual",
    cache: "no-store",
  });
}

const failure = (request: NextRequest, code: string) => {
  const to = new URL("/login", request.nextUrl.origin);
  to.searchParams.set("error", code);
  return Response.redirect(to, 303);
};

export async function GET(request: NextRequest) {
  let res: Response | null = null;
  for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
    try {
      res = await callUpstream(request);
    } catch {
      res = null;
    }
    if (res && res.status !== 502) break;
    if (attempt < RETRIES) await sleep(RETRY_DELAY_MS);
  }
  if (!res) return failure(request, "UPSTREAM_ERROR");

  if (res.status >= 300 && res.status < 400) {
    // 리다이렉트와 Set-Cookie를 그대로 전달한다
    const headers = new Headers();
    const location = res.headers.get("location");
    if (location) headers.set("location", location);
    for (const cookie of res.headers.getSetCookie()) headers.append("set-cookie", cookie);
    return new Response(null, { status: res.status, headers });
  }

  // 리다이렉트가 아니면 서버가 보낸 오류다. 코드를 읽어 안내 화면에 넘긴다
  const body = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
  return failure(request, body?.error?.code ?? "UNKNOWN");
}
