"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { isUnauthorized, useMe } from "@/lib/auth";
import { loginUrl } from "@/lib/login-url";

/** 로그인이 필요한 화면을 감싼다. 세션이 없으면 로그인 후 현재 주소로 돌아오게 보낸다 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { data, error, refetch } = useMe();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const unauthorized = isUnauthorized(error);

  useEffect(() => {
    if (unauthorized) {
      window.location.replace(loginUrl(search ? `${pathname}?${search}` : pathname));
    }
  }, [unauthorized, pathname, search]);

  if (data) return children;
  if (error && !unauthorized) {
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div className="space-y-4">
          <p className="text-h3">사용자 정보를 불러오지 못했어요</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="text-label text-brand hover:text-brand-hover"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }
  return <div className="min-h-dvh" aria-busy="true" />;
}
