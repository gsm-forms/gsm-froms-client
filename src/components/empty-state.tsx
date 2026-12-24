import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** 피그마 H2·H3: 로고 아이콘 + 제목 + 안내 + (버튼) */
export function EmptyState({
  title,
  body,
  action,
  className,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      <Image src="/logo-mark.png" alt="" width={48} height={48} />
      <p className="mt-4 text-h3">{title}</p>
      {body && <p className="mt-2 text-body-small text-text-secondary">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
