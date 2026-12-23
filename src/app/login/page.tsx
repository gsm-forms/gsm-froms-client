import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { loginUrl } from "@/lib/login-url";

export const metadata = { title: "로그인 · GSM Forms" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-6">
      <div className="w-full max-w-[400px] rounded-lg border border-border bg-surface p-10 text-center shadow-popover">
        <h1 className="flex justify-center">
          <Logo size={40} className="text-brand" />
        </h1>
        <p className="mt-3 text-body-small text-text-secondary">
          광주소프트웨어마이스터고 설문·신청 폼
        </p>
        <Button asChild size="lg" className="mt-8 w-full">
          <a href={loginUrl(redirect)}>DataGSM으로 로그인</a>
        </Button>
      </div>
    </main>
  );
}
