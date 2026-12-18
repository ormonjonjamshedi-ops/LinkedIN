import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/toast";
import { useLanguage } from "@/i18n/Language";
import type { Person } from "./types";

const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/+$/, "");
export const tokenKey = "skilllink-token";

// Аксҳои навро сервер медиҳад. Аксҳои пешина бо ҳамон суроға мемонанд.
export function imageSrc(value: string) {
  return value.startsWith("/uploads/") ? baseUrl + value : value;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public field?: string,
  ) {
    super(message);
  }
}

// Ҳамаи дархостҳо аз ҳамин ҷо ба Express мераванд.
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const token = localStorage.getItem(tokenKey);
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = "Bearer " + token;
  // Барои FormData браузер сарлавҳаи multipart-ро худаш месозад.
  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  const response = await fetch(baseUrl + path, {
    method,
    signal,
    headers,
    body: isForm ? body : JSON.stringify(body),
    cache: "no-store",
  }).catch(() => {
    throw new Error("Нет связи с сервером. Проверьте запуск API.");
  });

  if (response.status === 204) return undefined as T;
  if (response.status === 401 && path !== "/auth/login" && token === localStorage.getItem(tokenKey)) {
    localStorage.removeItem(tokenKey);
    window.location.replace("/login");
  }
  const data = await response.json();
  if (!response.ok) throw new ApiError(data.message || "Ошибка запроса", data.field);
  return data;
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) =>
      localStorage.getItem(tokenKey) ? api<Person>("/auth/me", "GET", undefined, signal) : null,
  });
}

type Change = { path: string; method: "POST" | "PUT" | "DELETE"; body?: unknown; success?: string };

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
      await client.invalidateQueries();
      onSaved?.();
    },
  });
}
