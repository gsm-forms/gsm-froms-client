"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const Tabs = TabsPrimitive.Root;

/** 피그마 GSM/Underline tab: 탭 간격 24, 높이 48, 선택된 탭 아래 1px 밑줄 */
export function TabsList({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn("flex gap-6 border-b border-border", className)}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "-mb-px flex h-12 min-w-10 shrink-0 items-center whitespace-nowrap justify-center gap-1.5 border-b border-transparent px-1 text-[14px] leading-5 font-medium text-text-secondary hover:text-text data-[state=active]:border-text data-[state=active]:font-semibold data-[state=active]:text-text",
        className,
      )}
      {...props}
    />
  );
}

export const TabsContent = TabsPrimitive.Content;

/** 피그마 GSM/Tab: 높이 40, 모서리 8. 선택된 탭은 연한 보라 배경. 결과 화면의 요약·개별 응답·제출 현황에 쓴다 */
export function PillTabsList({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn("-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0", className)} {...props} />;
}

export function PillTabsTrigger({
  className,
  count,
  children,
  ...props
}: ComponentProps<typeof TabsPrimitive.Trigger> & { count?: number }) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 text-[14px] max-sm:px-3 leading-5 font-medium text-text-secondary hover:bg-disabled data-[state=active]:bg-tint data-[state=active]:font-semibold data-[state=active]:text-text",
        className,
      )}
      {...props}
    >
      {children}
      {count !== undefined && <span className="text-caption font-medium">{count}</span>}
    </TabsPrimitive.Trigger>
  );
}
