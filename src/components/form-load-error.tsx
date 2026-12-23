import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";

/** 폼을 못 불러왔을 때. 권한이 없으면 피그마 V6 카드, 없는 폼이면 안내, 그 밖에는 실패 안내 */
export function FormLoadError({ error, what = "폼" }: { error: unknown; what?: string }) {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 403) {
    return (
      <>
        <AppHeader />
        <main className="grid min-h-[calc(100dvh-64px)] place-items-center bg-canvas px-4">
          <div className="flex w-full max-w-[560px] flex-col items-center rounded-2xl border border-border bg-surface px-6 py-10 text-center sm:px-10">
            <Logo className="[&>span]:sr-only" size={48} />
            <h1 className="mt-4 text-h2">이 폼의 {what}를 볼 권한이 없어요</h1>
            <p className="mt-2 text-body-small text-text-secondary">폼을 만든 사람에게 권한을 요청해 주세요.</p>
            <Button asChild className="mt-8">
              <Link href="/">홈으로</Link>
            </Button>
          </div>
        </main>
      </>
    );
  }
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="space-y-4">
        <p className="text-h3">{status === 404 ? "폼을 찾을 수 없어요" : "폼을 불러오지 못했어요"}</p>
        <Link href="/" className="text-label text-brand hover:text-brand-hover">
          홈으로 돌아가기
        </Link>
      </div>
    </div>
  );
}
