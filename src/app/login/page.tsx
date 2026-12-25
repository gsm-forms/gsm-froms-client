import { Logo } from "@/components/logo";
import Image from "next/image";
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
  // 피그마 L1: 위에 로고 헤더, 가운데 440px 카드
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-16 shrink-0 items-center justify-center border-b border-border bg-surface px-10">
        <div className="flex w-full max-w-[1200px] items-center">
          <Logo />
        </div>
      </header>
      <main className="grid flex-1 place-items-center px-6 py-10">
        <div className="flex w-full max-w-[440px] flex-col items-center rounded-2xl border border-border bg-surface px-10 pt-12 pb-10">
          <Image src="/logo-mark.png" alt="" width={48} height={48} priority />
          <h1 className="mt-6 text-[24px] leading-8 font-semibold tracking-[-0.015em] text-text">GSM Forms에 로그인</h1>
          {message && (
            <p role="alert" className="mt-6 w-full rounded-lg bg-error-bg px-4 py-3 text-body-small text-error">
              {message}
            </p>
          )}
          <a
            href={loginUrl(redirect)}
            className="relative mt-8 flex h-11 w-full items-center justify-center rounded-md border border-[#e2e8f0] bg-[#000000] text-[14px] font-medium text-[#ffffff]"
          >
            <Image src="/datagsm-mark.svg" alt="" width={17} height={13} className="absolute left-6" />
            DataGSM으로 계속하기
          </a>
        </div>
      </main>
    </div>
  );
}
