import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/toast";
import { useLanguage } from "@/i18n/Language";
import { api } from "./api";

type Action = {
  path: string;
  method: "POST" | "PUT" | "DELETE";
  body?: object;
  success?: string;
};

// После изменения поста обновляем только связанные данные.
export function usePostAction(onDone?: () => void) {
  const client = useQueryClient();
  const toast = useToast();
  const { t } = useLanguage();
  return useMutation({
    mutationFn: ({ path, method, body }: Action) => api(path, method, body),
    onError: toast.onError,
    onSuccess: async (_, action) => {
      toast.show(action.success || t.changesSaved);
      if (action.path.endsWith("/comments")) {
        await client.invalidateQueries({ queryKey: ["comments", action.path] });
      }
      if (action.method === "DELETE" && /^\/posts\/\d+$/.test(action.path)) {
        client.removeQueries({ queryKey: ["comments", action.path + "/comments"] });
        void client.invalidateQueries({ queryKey: ["notifications"] });
      }
      await client.invalidateQueries({ queryKey: ["posts"] });
      onDone?.();
    },
  });
}
