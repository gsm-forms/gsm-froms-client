import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AuthGate } from "@/components/auth-gate";

// 로그인해야 보이는 화면이라 검색에는 싣지 않는다 (링크 미리보기는 그대로 나온다)
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}
