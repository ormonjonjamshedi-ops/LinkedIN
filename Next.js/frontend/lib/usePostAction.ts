import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

type Action = {
  path: string;
  method: "POST" | "PUT" | "DELETE";
  body?: object;
};

// После изменения поста обновляем только связанные данные.
export function usePostAction(onDone?: () => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method, body }: Action) => api(path, method, body),
    onSuccess: async (_, action) => {
      if (action.path.endsWith("/comments")) {
        await client.invalidateQueries({ queryKey: ["comments", action.path] });
      }
      if (action.method === "DELETE") {
        client.removeQueries({ queryKey: ["comments", action.path + "/comments"] });
        void client.invalidateQueries({ queryKey: ["notifications"] });
      }
      await client.invalidateQueries({ queryKey: ["posts"] });
      onDone?.();
    },
  });
}
