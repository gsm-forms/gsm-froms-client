"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { QuestionType } from "./form-types";

/**
 * 선택지 정원과 대기열 (서버 capacity 모듈 기준. 피그마에는 이 화면이 없어서 이 문서가 기준이다).
 *
 *   GET /forms/:id/options/capacity → OptionSeat[]. 정원을 둔 선택지만 온다. 폼 멤버나 지금 응답할 수 있는 학생, 이미 낸 학생이 볼 수 있다
 *   PUT /forms/:id/options/:optionId/capacity { capacity, waitlist } → { optionId, capacity, taken, waiting }  (OWNER·EDITOR)
 *     실패: 403 ANONYMOUS_FORM 익명 폼, 404 정원을 둘 수 없는 선택지, 409 CAPACITY_BELOW_TAKEN 확정 인원보다 적게는 못 줄임
 *   POST /forms/:id/responses → 대기열이 꺼진 선택지가 차 있으면 409 NO_CAPACITY
 *
 * 자리는 저장하지 않고 "그 선택지를 고른 순서"로 센다. 앞에서 capacity명이 확정, 나머지는 대기이고,
 * 응답이 취소되거나 정원이 늘면 다음 대기자가 저절로 확정된다. 그래서 승격 버튼은 없다 (POST .../promote는 확정 여부만 알려 준다).
 *
 * 정원을 없애는 API가 없어서 한 번 정한 정원은 지우지 못하게 안내한다.
 */
export type SeatStatus = "CONFIRMED" | "WAITING";

export type OptionSeat = {
  optionId: string;
  capacity: number;
  /** 대기열 사용 여부. 끄면 정원이 찬 선택지는 더 고를 수 없다 */
  waitlist: boolean;
  /** 확정된 인원 (정원을 넘지 않는다) */
  taken: number;
  /** 대기 중인 인원 */
  waiting: number;
  /** 내 자리. 이 선택지를 고르지 않았으면 null */
  mine?: { status: SeatStatus; waitingNumber: number | null } | null;
};

/** 정원을 둘 수 있는 질문 유형 (서버 LIMITABLE) */
export const CAPACITY_TYPES: QuestionType[] = ["SINGLE_CHOICE", "MULTI_CHOICE", "DROPDOWN"];

export const MAX_CAPACITY = 100000;

const key = (formId: number | undefined) => ["capacity", formId] as const;

/** optionId로 찾는 정원 목록. 정원이 없거나 못 불러오면 비어 있다 (화면은 정원 없이도 동작해야 한다) */
export function useOptionSeats(formId: number | undefined, enabled: boolean) {
  return useQuery({
    queryKey: key(formId),
    queryFn: () => api<OptionSeat[]>(`/forms/${formId}/options/capacity`),
    enabled: enabled && formId !== undefined,
    retry: false,
    select: (list) => Object.fromEntries(list.map((s) => [s.optionId, s])) as Record<string, OptionSeat>,
  });
}

export function useSetCapacity(formId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ optionId, capacity, waitlist }: { optionId: string; capacity: number; waitlist: boolean }) =>
      api<Pick<OptionSeat, "optionId" | "capacity" | "waitlist" | "taken" | "waiting">>(`/forms/${formId}/options/${optionId}/capacity`, {
        method: "PUT",
        body: { capacity, waitlist },
      }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key(formId) }),
  });
}

export type SeatTone = "muted" | "warning" | "brand";

/** 선택지 옆에 붙이는 안내 */
export function seatHint(seat: OptionSeat | undefined): { text: string; tone: SeatTone } | null {
  if (!seat) return null;
  if (seat.mine) {
    return seat.mine.status === "CONFIRMED"
      ? { text: "내 자리 확정", tone: "brand" }
      : { text: `대기 ${seat.mine.waitingNumber ?? seat.waiting}번째`, tone: "brand" };
  }
  if (seat.taken >= seat.capacity) {
    return { text: seat.waitlist ? `정원 마감 · 대기 ${seat.waiting}명` : "정원 마감", tone: "warning" };
  }
  return { text: `남은 자리 ${seat.capacity - seat.taken}명`, tone: "muted" };
}
