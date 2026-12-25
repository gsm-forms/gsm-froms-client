import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export const metadata = { title: "페이지를 찾을 수 없어요 · GSM Forms" };

/** 없는 주소. 로그인하지 않아도 보여야 해서 계정 정보를 부르는 헤더는 쓰지 않는다 */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-16 shrink-0 items-center justify-center border-b border-border bg-surface px-10">
        <div className="flex w-full max-w-[1200px] items-center">
          <Logo />
        </div>
      </header>
      <main className="grid flex-1 place-items-center px-4 pt-10 pb-26">
        <div className="flex w-full max-w-[560px] flex-col items-center rounded-2xl border border-border bg-surface px-10 py-12 text-center">
          <Image src="/logo-mark.png" alt="" width={48} height={48} />
          <h1 className="mt-6 text-h1">페이지를 찾을 수 없어요</h1>
          <p className="mt-2 text-body-small text-text-secondary">주소가 바뀌었거나 잘못 입력됐어요.</p>
          <Button asChild className="mt-6">
            <Link href="/">홈으로</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
