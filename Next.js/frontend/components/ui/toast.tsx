"use client";

import { createContext, useContext, useState } from "react";
import { Toast } from "radix-ui";
import { CircleCheck, CircleAlert, X } from "lucide-react";
import { useLanguage } from "@/i18n/Language";

type Notice = { id: number; message: string; error: boolean };
const ToastContext = createContext<(message: string, error?: boolean) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const [notice, setNotice] = useState<Notice | null>(null);

  function show(message: string, error = false) {
    setNotice({ id: Date.now(), message, error });
  }

  return (
    <ToastContext.Provider value={show}>
      <Toast.Provider duration={3200} label={t.notifications}>
        {children}
        {notice && (
          <Toast.Root
            key={notice.id}
            onOpenChange={(open) => {
              if (!open) setNotice(null);
            }}
            className="flex items-center gap-3 rounded-xl border bg-popover px-4 py-3 text-popover-foreground shadow-lg motion-safe:animate-in motion-safe:slide-in-from-bottom-2"
          >
            {notice.error ? (
              <CircleAlert className="size-5 shrink-0 text-destructive" />
            ) : (
              <CircleCheck className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            )}
            <Toast.Description className="flex-1 text-sm font-medium">
              {notice.message}
            </Toast.Description>
            <Toast.Close
              aria-label={t.close}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted"
            >
              <X size={16} />
            </Toast.Close>
          </Toast.Root>
        )}
        <Toast.Viewport
          label={t.notifications + " (F8)"}
          className="fixed right-4 bottom-[calc(82px+env(safe-area-inset-bottom))] z-[100] w-fit max-w-[calc(100vw-32px)] outline-none min-[900px]:bottom-5"
        />
      </Toast.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  const { errorText } = useLanguage();
  return { show, onError: (error: Error) => show(errorText(error), true) };
}
