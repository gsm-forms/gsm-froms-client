"use client";

// 디자인 비교용: 가짜 API로 실제 화면을 띄운다 (개발 서버 전용)
import "../../mock-api";

import { notFound } from "next/navigation";
import { Suspense, useEffect } from "react";
import Page from "@/app/(app)/forms/[formId]/page";

export default function MockPage() {
  // ?design=editor 는 시안처럼 새 질문을 선택한 상태로 연다
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("design") !== "editor") return;
    const timer = setInterval(() => {
      const card = document.querySelector<HTMLElement>('#question-3 div[tabindex="0"][role="button"]:not([aria-label])');
      if (!card) return;
      card.click();
      clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, []);
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Page />
    </Suspense>
  );
}
