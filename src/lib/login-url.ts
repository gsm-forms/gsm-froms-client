/** 서버의 redirectSchema와 같은 규칙: 같은 사이트 안의 경로만 허용한다 */
export function safeRedirect(value: string | null | undefined): string | undefined {
  if (!value || value.length > 2048) return undefined;
  return /^\/(?!\/)[\x21-\x5b\x5d-\x7e]*$/.test(value) ? value : undefined;
}

/** 로그인 시작 주소. 로그인 뒤 redirect 경로로 돌아온다 */
export function loginUrl(redirect?: string): string {
  const safe = safeRedirect(redirect);
  return safe
    ? `/api/v1/auth/login?redirect=${encodeURIComponent(safe)}`
    : "/api/v1/auth/login";
}
