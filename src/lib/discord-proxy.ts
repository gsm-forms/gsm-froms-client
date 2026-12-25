import type { NextRequest } from "next/server";
import { loginUrl } from "./login-url";

/**
 * Discord 연동 주소는 브라우저가 직접 열어서, 서버 오류가 JSON 그대로 보인다.
 * 서버를 대신 불러 리다이렉트는 그대로 넘기고, 오류는 알림 설정(피그마 O14-2)으로 코드를 달아 보낸다.
 */
const API_URL = process.env.API_URL ?? "http://localhost:4000";

const redirect = (location: string, cookies: string[] = []) => {
  const headers = new Headers({ location, "cache-control": "no-store" });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(null, { status: 302, headers });
};

export async function proxyDiscord(request: NextRequest, step: "authorize" | "callback"): Promise<Response> {
  const forwarded: Record<string, string> = {};
  for (const name of ["cookie", "user-agent", "x-forwarded-for"]) {
    const value = request.headers.get(name);
    if (value) forwarded[name] = value;
  }
  let code = "UPSTREAM_ERROR";
  try {
    // 승인 코드와 state는 한 번만 쓸 수 있어 다시 보내지 않는다
    const res = await fetch(`${API_URL}/api/v1/users/me/discord/${step}${request.nextUrl.search}`, {
      headers: forwarded,
      redirect: "manual",
      cache: "no-store",
    });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) return redirect(location, res.headers.getSetCookie());
    // 세션이 없으면 로그인한 뒤 알림 설정으로 돌아온다
    if (res.status === 401) return redirect(loginUrl("/settings"));
    const body = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
    code = body?.error?.code ?? code;
  } catch {
    // 서버에 닿지 못했다
  }
  return redirect(`/settings?${new URLSearchParams({ discord: code })}`);
}
