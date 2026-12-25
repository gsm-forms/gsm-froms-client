import Image from "next/image";
import { cn } from "@/lib/utils";

/** 로고 마크와 "GSM Forms" 워드마크 */
/** textClassName: 휴대폰에서 글자를 숨길 때처럼 워드마크만 따로 꾸밀 때 쓴다 */
export function Logo({ className, textClassName, size = 32 }: { className?: string; textClassName?: string; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-wordmark font-bold", className)}>
      <Image src="/logo-mark.png" alt="" width={size} height={size} priority />
      <span className={textClassName}>GSM Forms</span>
    </span>
  );
}
