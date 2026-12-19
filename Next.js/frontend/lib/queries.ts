import { queryOptions } from "@tanstack/react-query";
import { api } from "./request";
import type { Contact, Conversation } from "./types";

export function requestsQuery() {
  return queryOptions({
    queryKey: ["requests"],
    queryFn: () => api<Contact[]>("/connections/requests"),
  });
}

export function conversationsQuery(userId?: number) {
  return queryOptions({
    queryKey: ["conversations", userId],
    queryFn: ({ signal }) => api<Conversation[]>("/conversations", "GET", undefined, signal),
  });
}
