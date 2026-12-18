import { useQuery } from "@tanstack/react-query";
import { api, useMe } from "./api";
import type { Notice } from "./types";

type Notices = { items: Notice[]; unreadCount: number };

// У колокольчика и страницы один ключ и один набор данных.
export function useNotifications() {
  const me = useMe();
  return useQuery({
    queryKey: ["notifications", me.data?.id],
    queryFn: ({ signal }) => api<Notices>("/notifications", "GET", undefined, signal),
    enabled: !!me.data,
    refetchInterval: 4000,
  });
}
