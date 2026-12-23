import Image from "next/image";
import { cn } from "@/lib/utils";

/** 로고 마크와 "GSM Forms" 워드마크 */
export function Logo({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-wordmark font-bold", className)}>
      <Image src="/logo-mark.png" alt="" width={size} height={size} priority />
      GSM Forms
    </span>
  );
}
