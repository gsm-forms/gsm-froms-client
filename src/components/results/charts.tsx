import { cn } from "@/lib/utils";

/**
 * 결과 화면의 그래프. 색은 피그마를 따라 무채색이고, 많을수록 진하다.
 * 모든 조각·막대는 이름과 수를 title로 달아 마우스를 올리면 보인다.
 */
const SHADES = ["#18181b", "#71717a", "#a1a1aa", "#d4d4d8", "#e4e4e7"];
/** 원형 그래프로 보여 줄 수 있는 선택지 수 (피그마 GSM/Result chart/Pie) */
export const PIE_MAX = SHADES.length;

export type Slice = { id: string; label: string; count: number };
export type Bar = { id: string; label: string; /** 0~100. 숨긴 값은 null */ percent: number | null; text: string; top: boolean };
export type Column = { id: string; label: string; caption?: string; count: number | null };
export type StackRow = { id: string; label: string; segments: { id: string; label: string; count: number | null }[] };

const share = (count: number, total: number) => (total ? Math.round((count / total) * 100) : 0);

function Legend({ items, className }: { items: { id: string; label: string; color: string }[]; className?: string }) {
  return (
    <ul className={className}>
      {items.map((i) => (
        <li key={i.id} className="flex min-w-0 items-center gap-3 text-[14px] leading-5 font-medium">
          <span className="size-2.5 shrink-0 rounded-full" style={{ background: i.color }} aria-hidden />
          <span className="min-w-0 break-words">{i.label}</span>
        </li>
      ))}
    </ul>
  );
}

const point = (turn: number, r: number) => [80 + r * Math.sin(turn * 2 * Math.PI), 80 - r * Math.cos(turn * 2 * Math.PI)];

export function PieChart({ slices }: { slices: Slice[] }) {
  const total = slices.reduce((n, s) => n + s.count, 0);
  const ranked = [...slices].sort((a, b) => b.count - a.count).map((s) => s.id);
  // 조각은 선택지 순서대로 12시부터 시계 방향, 진하기는 많은 순서
  const arcs = slices.map((s, i) => {
    const from = slices.slice(0, i).reduce((n, p) => n + p.count, 0) / (total || 1);
    const rank = ranked.indexOf(s.id);
    return { ...s, from, size: s.count / (total || 1), color: SHADES[rank], light: rank < 2 };
  });

  return (
    <div className="flex items-center justify-center gap-10 pt-2 max-sm:flex-col max-sm:gap-5">
      <svg viewBox="0 0 160 160" className="size-40 shrink-0" role="img" aria-label={arcs.map((a) => `${a.label} ${share(a.count, total)}%`).join(", ")}>
        {arcs
          .filter((a) => a.count > 0)
          .map((a) => {
            const [x1, y1] = point(a.from, 80);
            const [x2, y2] = point(a.from + a.size, 80);
            const title = <title>{`${a.label} ${a.count}명 (${share(a.count, total)}%)`}</title>;
            return a.size >= 0.9999 ? (
              <circle key={a.id} cx={80} cy={80} r={80} fill={a.color}>
                {title}
              </circle>
            ) : (
              <path key={a.id} d={`M80 80 L${x1} ${y1} A80 80 0 ${a.size > 0.5 ? 1 : 0} 1 ${x2} ${y2} Z`} fill={a.color} stroke="var(--color-surface)" strokeWidth={2} strokeLinejoin="round">
                {title}
              </path>
            );
          })}
        {arcs
          // 좁은 조각에는 숫자가 들어가지 않는다. 마우스를 올리면 보인다
          .filter((a) => a.size >= 0.08)
          .map((a) => {
            const [x, y] = a.size >= 0.9999 ? [80, 80] : point(a.from + a.size / 2, 48);
            return (
              <text key={a.id} x={x} y={y} textAnchor="middle" dominantBaseline="central" className="pointer-events-none text-[14px] font-medium" fill={a.light ? "var(--color-surface)" : "var(--color-text)"}>
                {share(a.count, total)}%
              </text>
            );
          })}
      </svg>
      <Legend className="flex min-w-0 flex-col gap-4" items={arcs} />
    </div>
  );
}

/** 가로 막대. 가장 많은 답만 진하게 칠한다 */
export function BarList({ bars }: { bars: Bar[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {bars.map((b) => (
        <li key={b.id} className="flex flex-col gap-2" title={`${b.label} ${b.text}`}>
          <div className="flex items-center gap-4">
            <span className="min-w-0 flex-1 text-body-small">{b.label}</span>
            <span className={cn("shrink-0 text-caption", b.top ? "text-text" : "text-muted")}>{b.text}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-neutral-bg">
            <div className={cn("h-full rounded-full", b.top ? "bg-text" : "bg-border-input")} style={{ width: `${b.percent ?? 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const COLUMN_HEIGHT = 120;

/** 세로 막대 (척도·숫자). 값이 null이면 5명 미만이라 숨긴 것 */
export function ColumnChart({ columns, total }: { columns: Column[]; total: number }) {
  const top = Math.max(0, ...columns.map((c) => c.count ?? 0));
  return (
    <ul className="flex items-start pt-2">
      {columns.map((c) => {
        const isTop = c.count !== null && c.count === top && top > 0;
        const percent = c.count === null ? null : share(c.count, total);
        return (
          <li key={c.id} className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center" title={`${c.label} ${percent === null ? "5명 미만" : `${c.count}명 (${percent}%)`}`}>
            <div className="flex h-[148px] w-full flex-col items-center justify-end gap-1.5 border-b border-border">
              <span className={cn("text-[14px] leading-5", isTop ? "font-semibold" : "font-medium text-muted")}>{percent === null ? "–" : `${percent}%`}</span>
              <span
                className={cn("w-8 max-w-[70%] rounded-t-[4px]", isTop ? "bg-text" : "bg-border-input")}
                style={{ height: c.count ? Math.max(2, (c.count / top) * COLUMN_HEIGHT) : 0 }}
              />
            </div>
            <span className="text-[14px] leading-5 font-medium break-all">{c.label}</span>
            {c.caption && <span className="text-caption break-keep text-muted">{c.caption}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** 누적 가로 막대 (표 질문). 선택지 순서대로 진한 색부터 */
export function StackedBars({ rows, total }: { rows: StackRow[]; total: number }) {
  const options = rows[0]?.segments ?? [];
  // 선택지가 색보다 많으면 색이 되풀이된다. 막대에 올리면 이름이 보인다
  const color = (i: number) => SHADES[i % SHADES.length];
  return (
    <div className="flex flex-col gap-4">
      <Legend className="flex flex-wrap gap-x-5 gap-y-2" items={options.map((o, i) => ({ id: o.id, label: o.label, color: color(i) }))} />
      <ul className="flex flex-col gap-4">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-2">
            <span className="text-body-small">{r.label}</span>
            <div className="flex h-5 gap-0.5 overflow-hidden rounded-[4px] bg-neutral-bg">
              {r.segments.map((s, i) =>
                s.count ? (
                  <span key={s.id} style={{ width: `${(s.count / (total || 1)) * 100}%`, background: color(i) }} title={`${r.label}, ${s.label} ${s.count}명 (${share(s.count, total)}%)`} />
                ) : null,
              )}
            </div>
            <span className="text-caption text-muted">{r.segments.map((s) => `${s.label} ${s.count === null ? "5명 미만" : `${share(s.count, total)}%`}`).join(", ")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
