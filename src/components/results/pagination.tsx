import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** 이전 · 1 2 3 4 5 · 다음 (피그마 V2 하단) */
export function Pagination({ page, lastPage, onChange }: { page: number; lastPage: number; onChange: (page: number) => void }) {
  const start = Math.max(1, Math.min(page - 2, lastPage - 4));
  const pages = Array.from({ length: Math.min(5, lastPage) }, (_, i) => start + i);
  return (
    <nav aria-label="페이지" className="flex items-center justify-center gap-1">
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        이전
      </Button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          aria-current={p === page ? "page" : undefined}
          className={cn(
            "flex h-10 min-w-10 items-center justify-center rounded-md px-4 text-[14px] leading-5 font-medium",
            p === page ? "bg-brand text-surface" : "hover:bg-disabled",
          )}
          onClick={() => onChange(p)}
        >
          {p}
        </button>
      ))}
      <Button variant="secondary" size="sm" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>
        다음
      </Button>
    </nav>
  );
}
