import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/toast";
import { useLanguage } from "@/i18n/Language";
import type { Person } from "./types";

import { api, tokenKey } from "./request";

export { api, ApiError, tokenKey } from "./request";

// Токенро танҳо ба сервери худамон мефиристем. Аксҳои намунавӣ бетағйир мемонанд.
export function useImageSrc(value = "") {
  const uploaded = value.startsWith("/uploads/");
  const photo = useQuery({
    queryKey: ["photo", value],
    enabled: uploaded,
    staleTime: Infinity,
    gcTime: 60000,
    queryFn: async ({ signal }) => {
      const file = await api<Blob>(value, "GET", undefined, signal);
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
    },
  });
  if (!uploaded) return value;
  return photo.isError ? null : photo.data || "";
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) =>
      localStorage.getItem(tokenKey) ? api<Person>("/auth/me", "GET", undefined, signal) : null,
  });
}

type Change = { path: string; method: "POST" | "PUT" | "DELETE"; body?: unknown; success?: string };

// Навсозии танҳо маълумоте, ки амалиёт тағйир медиҳад.
function affectedQueries(path: string) {
  if (path.endsWith("/follow")) return ["profile", "posts"];
  if (path === "/users/me") return ["me", "profile", "search", "posts", "comments"];

  switch (path.split("/")[1]) {
    case "jobs":
      return ["jobs"];
    case "notifications":
      return ["notifications"];
    case "connections":
      return ["requests", "contacts", "suggestions", "profile", "conversations", "posts"];
    default:
      return ["profile"];
  }
}

// Пас аз сабт TanStack Query маълумоти саҳифаҳои фаъолро аз нав мегирад.
export function useSave(onSaved?: () => void) {
  const client = useQueryClient();
  const toast = useToast();
  const { t } = useLanguage();
  return useMutation({
    mutationFn: ({ path, method, body }: Change) => api(path, method, body),
    onError: toast.onError,
    onSuccess: async (_, action) => {
      toast.show(action.success || t.changesSaved);
      const keys = affectedQueries(action.path);
      await Promise.all(keys.map((key) => client.invalidateQueries({ queryKey: [key] })));
      onSaved?.();
    },
  });
}
