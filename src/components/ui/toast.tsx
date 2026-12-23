"use client";

import hotToast, { Toaster as HotToaster } from "react-hot-toast";

// 피그마 GSM/Toast: 흰 바탕, 모서리 12, popover 그림자, 본문 14/22, 오른쪽에 글자 버튼(선택).
// 화면 아래 가운데에서 32px 띄운다. 띄우고 지우는 건 react-hot-toast가 맡고, 모양만 여기서 그린다.

type Action = { label: string; onClick: () => void };

/**
 * 토스트를 띄운다. 같은 id로 다시 부르면 쌓지 않고 바꿔 끼운다.
 * action은 "되돌리기" 같은 글자 버튼 하나.
 */
export function toast(message: string, options: { id?: string; action?: Action } = {}) {
  const { id, action } = options;
  return hotToast.custom(
    (t) => (
      <div
        role="status"
        aria-live="polite"
        className={`flex w-max max-w-[min(480px,calc(100vw-32px))] items-center justify-between gap-2 rounded-lg bg-surface py-2 pr-2 pl-4 shadow-popover transition-opacity duration-200 ${t.visible ? "opacity-100" : "opacity-0"}`}
      >
        <p className="min-w-0 flex-1 text-body-small break-keep text-text">{message}</p>
        {action && (
          <button
            type="button"
            onClick={() => {
              action.onClick();
              hotToast.dismiss(t.id);
            }}
            className="flex h-10 shrink-0 items-center rounded-md px-3 text-label text-text hover:bg-disabled active:bg-closed-bg"
          >
            {action.label}
          </button>
        )}
      </div>
    ),
    { id, duration: 4000 },
  );
}

export function Toaster() {
  return <HotToaster position="bottom-center" gutter={8} containerStyle={{ bottom: 32 }} />;
}
