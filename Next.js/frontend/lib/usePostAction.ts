import { useMutation, useQueryClient, type InfiniteData, type QueryClient } from "@tanstack/react-query";
import type { Post } from "./types";
import type { PostPage } from "./usePosts";
import { useToast } from "@/components/ui/toast";
import { useLanguage } from "@/i18n/Language";
import { api } from "./api";

type Action = {
  path: string;
  method: "POST" | "PUT" | "DELETE";
  body?: object;
  success?: string;
};

// Як пост метавонад ҳам дар навор ва ҳам дар репост намоён бошад.
export function updatePost(client: QueryClient, id: number, changes: Partial<Post>) {
  client.setQueriesData<InfiniteData<PostPage>>({ queryKey: ["posts"] }, (data) => {
    if (!data) return data;
    const pages = data.pages.map((page) => ({
      ...page,
      items: page.items.map((post) => post.id === id ? { ...post, ...changes } : post),
    }));
    return { ...data, pages };
  });
}

export function usePostAction(onDone?: () => void) {
  const client = useQueryClient();
  const toast = useToast();
  const { t } = useLanguage();
  return useMutation({
    mutationFn: ({ path, method, body }: Action) => api<Partial<Post>>(path, method, body),
    onError: toast.onError,
    onSuccess: async (result, action) => {
      toast.show(action.success || t.changesSaved);
      const [, , id, kind] = action.path.split("/");
      const editing = id && !kind && action.method === "PUT";

      if (kind === "comments") {
        await client.invalidateQueries({ queryKey: ["comments", action.path] });
      } else if (kind === "like" || kind === "bookmark" || editing) {
        await client.cancelQueries({ queryKey: ["posts"] });
        updatePost(client, Number(id), result);
        // Фақат рӯйхате, ки тартиб ё ҳайаташ иваз шуд, аз сервер нав мешавад.
        const tab = editing ? "search" : kind === "like" ? "popular" : "bookmarks";
        await client.invalidateQueries({ queryKey: ["posts", tab] });
      } else {
        if (!kind && action.method === "DELETE") {
          client.removeQueries({ queryKey: ["comments", action.path + "/comments"] });
          void client.invalidateQueries({ queryKey: ["notifications"] });
        }
        await client.invalidateQueries({ queryKey: ["posts"] });
      }
      onDone?.();
    },
  });
}
