import { useInfiniteQuery } from "@tanstack/react-query";
import { api, useMe } from "./api";
import type { Post } from "./types";

export type PostPage = { items: Post[]; total: number; published: number };

export function usePosts(tab: string, post = "", q = "") {
  const me = useMe();
  const query = useInfiniteQuery({
    queryKey: ["posts", tab, me.data?.id, post, q],
    enabled: !!me.data && (tab !== "search" || !!q),
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ tab, limit: "5", offset: String(pageParam) });
      if (post) params.set("post", post);
      if (q) params.set("q", q);
      return api<PostPage>("/posts?" + params, "GET", undefined, signal);
    },
    getNextPageParam: (last, pages) => {
      const shown = pages.reduce((total, page) => total + page.items.length, 0);
      if (last.items.length && shown < last.total) return shown;
    },
    staleTime: 0,
    refetchInterval: tab === "search" ? false : 15000,
  });

  // Агар байни ду саҳифа пост илова шавад, сарҳади онҳо метавонад такрор шавад.
  const unique = new Map<string, Post>();
  for (const page of query.data?.pages ?? []) {
    for (const item of page.items) {
      unique.set(item.id + "-" + (item.sharedBy?.id || 0), item);
    }
  }
  return {
    ...query,
    items: [...unique.values()],
    total: query.data?.pages[0].total,
    published: query.data?.pages[0].published,
  };
}
