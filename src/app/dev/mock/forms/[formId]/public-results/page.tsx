"use client";

// 디자인 비교용: 가짜 API로 실제 화면을 띄운다 (개발 서버 전용)
import "../../../mock-api";

import { notFound } from "next/navigation";
import { Suspense } from "react";
import Page from "@/app/(app)/forms/[formId]/public-results/page";

export default function MockPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Page />
    </Suspense>
  );
}
