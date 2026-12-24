"use client";

import { toast as sonner, Toaster as SonnerToaster } from "sonner";

// Sonner 기본 토스트를 쓴다. 모양은 Sonner가 그리고, 여기서는 글꼴과 위치만 맞춘다.

type Action = { label: string; onClick: () => void };

/**
 * 토스트를 띄운다. 같은 id로 다시 부르면 쌓지 않고 바꿔 끼운다.
 * action은 "되돌리기" 같은 글자 버튼 하나.
 */
export function toast(message: string, options: { id?: string; action?: Action } = {}) {
  const { id, action } = options;
  return sonner(message, {
    id,
    duration: 4000,
    ...(action && { action: { label: action.label, onClick: action.onClick } }),
  });
}

export function Toaster() {
  return <SonnerToaster position="bottom-center" offset={32} mobileOffset={16} gap={8} style={{ fontFamily: "inherit" }} />;
}
