"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { tokenKey } from "@/lib/api";
import { LanguageProvider } from "@/i18n/Language";

export default function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30000, retry: false } },
      }),
  );

  // Агар ҳисоб дар равзанаи дигар иваз шавад, маълумоти пешинаро намоиш надиҳем.
  useEffect(() => {
    function syncAccount(event: StorageEvent) {
      if (event.key === tokenKey) window.location.replace("/");
    }
    window.addEventListener("storage", syncAccount);
    return () => window.removeEventListener("storage", syncAccount);
  }, []);

  return (
    <LanguageProvider>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </LanguageProvider>
  );
}
