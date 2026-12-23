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

/** 마감까지 남은 시간 문구. 지났으면 null */
export function formatRemaining(iso: string, now = Date.now()): string | null {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return null;
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 1) return "1시간 이내";
  if (hours < 24) return `${hours}시간 남음`;
  return `${Math.floor(hours / 24)}일 남음`;
}
