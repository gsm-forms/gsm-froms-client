"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";

type Options = {
  title: string;
  description?: string;
  confirmLabel?: string;
  /** 되돌릴 수 없는 동작이면 빨간 버튼 */
  danger?: boolean;
};

type Confirm = (options: Options) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

/** window.confirm 대신 쓰는 확인 모달: `if (!(await confirm({ ... }))) return;` */
export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("ConfirmProvider 안에서만 쓸 수 있어요");
  return confirm;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<Options | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback<Confirm>(
    (next) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setOptions(next);
      }),
    [],
  );

  const close = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOptions(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog open={options !== null} onOpenChange={(open) => !open && close(false)}>
        <DialogContent>
          {options && (
            <>
              <div>
                <DialogTitle className="h-10 pr-12 leading-10">{options.title}</DialogTitle>
                {options.description && <DialogDescription className="whitespace-pre-line">{options.description}</DialogDescription>}
              </div>
              <DialogFooter>
                <Button type="button" variant="secondary" size="sm" onClick={() => close(false)}>
                  취소
                </Button>
                <Button type="button" variant={options.danger ? "danger" : "primary"} size="sm" autoFocus onClick={() => close(true)}>
                  {options.confirmLabel ?? "확인"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </ConfirmContext.Provider>
  );
}
