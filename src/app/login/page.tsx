import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { loginUrl } from "@/lib/login-url";

export const metadata = { title: "로그인 · GSM Forms" };

/** 서버가 로그인 callback에서 돌려주는 오류 코드별 안내 */
const ERROR_MESSAGE: Record<string, string> = {
  UPSTREAM_ERROR: "DataGSM과 연결이 원활하지 않아 로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.",
  STATE_MISMATCH: "로그인 요청이 만료됐어요. 다시 로그인해 주세요.",
  OAUTH_FAILED: "DataGSM 로그인에 실패했어요. 다시 시도해 주세요.",
  RATE_LIMITED: "로그인 시도가 너무 많아요. 잠시 뒤 다시 시도해 주세요.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; error?: string }>;
}) {
  const { redirect, error } = await searchParams;
  const message = error ? (ERROR_MESSAGE[error] ?? "로그인하지 못했어요. 다시 시도해 주세요.") : null;
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-6">
      <div className="w-full max-w-[400px] rounded-lg border border-border bg-surface p-10 text-center shadow-popover">
        <h1 className="flex justify-center">
          <Logo size={40} className="text-brand" />
        </h1>
        <p className="mt-3 text-body-small text-text-secondary">
          광주소프트웨어마이스터고 설문·신청 폼
        </p>
        {message && (
          <p role="alert" className="mt-6 rounded-lg bg-error-bg px-4 py-3 text-body-small text-error">
            {message}
          </p>
        )}
        <Button asChild size="lg" className={message ? "mt-4 w-full" : "mt-8 w-full"}>
          <a href={loginUrl(redirect)}>DataGSM으로 로그인</a>
        </Button>
      </div>
    </main>
  );
}
