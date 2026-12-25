const md = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" });
const mdHm = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** "12월 11일" */
export const formatDate = (iso: string) => md.format(new Date(iso));
/** "12월 15일 09:00" */
export const formatDateTime = (iso: string) => mdHm.format(new Date(iso));

const hm = new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });
const mdW = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", weekday: "short" });

/** "오늘 18:00", "내일 18:00", "12월 13일 (일) 18:00" */
export function formatDue(iso: string, now = Date.now()): string {
  const d = new Date(iso);
  const day = (t: Date) => new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  const diff = Math.round((day(d) - day(new Date(now))) / 86_400_000);
  const time = hm.format(d);
  if (diff === 0) return `오늘 ${time}`;
  if (diff === 1) return `내일 ${time}`;
  const parts = mdW.formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("month")} ${get("day")}일 (${get("weekday")}) ${time}`;
}

const pad = (n: number) => String(n).padStart(2, "0");
/** ISO 시각 → 날짜·시간 입력칸 값 ("2026-12-11T18:00") (내 시간대, 분 단위) */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
/** 날짜·시간 입력칸 값 ("2026-12-11T18:00") → ISO 시각. 비었으면 null */
export function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

/** "12월 6일 (일) 08:15" */
export function formatDateTimeWeek(iso: string): string {
  const d = new Date(iso);
  const parts = mdW.formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("month")} ${get("day")}일 (${get("weekday")}) ${hm.format(d)}`;
}

/** "12월 11일 (금)" */
export function formatDateWeek(iso: string): string {
  const parts = mdW.formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("month")} ${get("day")}일 (${get("weekday")})`;
}

/** "방금", "2분 전", "3시간 전", "어제", "3일 전", 그 뒤는 "12월 3일" */
export function formatAgo(iso: string, now = Date.now()): string {
  const min = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  const days = Math.floor(min / (60 * 24));
  if (days === 1) return "어제";
  if (days < 7) return `${days}일 전`;
  return formatDate(iso);
}
