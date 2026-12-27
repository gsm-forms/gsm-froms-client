import { Logo } from "@/components/logo";
import Image from "next/image";
import type { Metadata } from "next";
import { loginUrl } from "@/lib/login-url";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

/** 검색에 실리는 유일한 화면이라 제목에 서비스 이름과 학교 이름을 쓴다 */
export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} | 광주소프트웨어마이스터고 폼·설문 서비스` },
  // ?redirect=, ?error= 가 붙은 주소를 같은 화면으로 묶는다
  alternates: { canonical: "/login" },
};

/** 검색 엔진에 알려 주는 서비스 정보 */
const JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  alternateName: ["GSM 폼", "GSM폼", "지에스엠 폼"],
  description: SITE_DESCRIPTION,
  url: `${SITE_URL}/login`,
  image: `${SITE_URL}/opengraph-image.png`,
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  inLanguage: "ko",
}).replace(/</g, "\\u003c");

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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON_LD }} />
      <header className="flex h-16 shrink-0 items-center justify-center border-b border-border bg-surface px-10">
        <div className="flex w-full max-w-[1200px] items-center">
          <Logo />
        </div>
      </header>
      {/* 피그마는 헤더를 포함한 화면 전체의 가운데에 카드를 둔다. 아래 여백에 헤더 높이(64)를 더한다 */}
      <main className="grid flex-1 place-items-center px-6 pt-10 pb-26">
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
            className="relative mt-8 h-11 w-[230px] shrink-0 rounded-md border border-[#e2e8f0] bg-[#000000] text-[14px] font-medium text-[#ffffff]"
          >
            {/* 아이콘과 글자 위치는 피그마의 DG로그인버튼 비율 그대로 */}
            <Image src="/datagsm-mark.svg" alt="" width={11} height={13} className="absolute top-1/2 left-[6.67%] -translate-y-1/2" />
            <span className="absolute inset-y-0 right-[21.33%] left-[33%] flex items-center justify-center whitespace-nowrap">
              DataGSM으로 계속하기
            </span>
          </a>
        </div>
      </main>
    </div>
  );
}
