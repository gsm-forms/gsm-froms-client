import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * globals.css @theme에 정의한 글자 스타일(text-h1, text-body-small 등)과 그림자를 tailwind-merge에 알려 준다.
 * 알려 주지 않으면 text-body-small을 글자색으로 착각해서, text-text-secondary와 함께 쓰면 글자 크기를 지워 버린다.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "wordmark", "h1", "h2", "h3", "body", "body-small", "label", "caption", "badge"] }],
      shadow: [{ shadow: ["popover", "dialog", "hover"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
