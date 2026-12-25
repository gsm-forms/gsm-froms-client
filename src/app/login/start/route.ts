import { safeRedirect } from "@/lib/login-url";
import type { NextRequest } from "next/server";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

/**
 * 로그인 시작. 서버의 /auth/login 을 대신 불러 DataGSM 으로 보낸다.
 * 브라우저가 서버 API 로 바로 가면, DataGSM 연결 실패 같은 오류가 JSON 그대로 보이기 때문이다.
 * 서버가 DataGSM 설정을 새로 받다가 시간이 넘으면(502) 한 번 더 시도한다. 시작 요청은 다시 보내도 안전하다.
 * 그래도 실패하면 오류 코드를 달아 로그인 화면으로 돌려보낸다.
 */
export async function GET(request: NextRequest) {
  const redirect = safeRedirect(request.nextUrl.searchParams.get("redirect"));
  const query = redirect ? `?redirect=${encodeURIComponent(redirect)}` : "";
  let code = "UPSTREAM_ERROR";

  // 한 번에 최대 15초라 재시도는 한 번만 한다
  for (let attempt = 0; attempt < 2; attempt += 1) try {
    const forwardedFor = request.headers.get("x-forwarded-for");
    const res = await fetch(`${API_URL}/api/v1/auth/login${query}`, {
      redirect: "manual",
      cache: "no-store",
      headers: forwardedFor ? { "x-forwarded-for": forwardedFor } : undefined,
      // 서버는 DataGSM 을 10초까지 기다린다. 그보다 조금 길게 잡는다
      signal: AbortSignal.timeout(15_000),
    });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      const headers = new Headers({ location, "cache-control": "no-store" });
      // 로그인 확인에 쓰는 쿠키를 그대로 넘긴다
      for (const cookie of res.headers.getSetCookie()) headers.append("set-cookie", cookie);
      return new Response(null, { status: 302, headers });
    }
    const body = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
    code = body?.error?.code ?? code;
    if (res.status !== 502) break;
  } catch {
    // 서버에 닿지 못했거나 시간이 넘었다
    code = "UPSTREAM_ERROR";
  }

  const params = new URLSearchParams({ error: code });
  if (redirect) params.set("redirect", redirect);
  return new Response(null, { status: 302, headers: { location: `/login?${params}`, "cache-control": "no-store" } });
}
