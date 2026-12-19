import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { api } from "@/lib/api";
import { usePostAction, updatePost } from "@/lib/usePostAction";
import type { PostComment } from "@/lib/types";
import { useLanguage } from "@/i18n/Language";
import { Avatar, Loading, Problem } from "../Common";
import Time from "../Time";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

export default function Comments({ postId }: { postId: number }) {
  const { t } = useLanguage();
  const client = useQueryClient();
  const [text, setText] = useState("");
  const path = "/posts/" + postId + "/comments";
  const comments = useQuery({
    queryKey: ["comments", path],
    queryFn: ({ signal }) => api<PostComment[]>(path, "GET", undefined, signal),
    staleTime: 0,
    refetchInterval: 4000,
  });
  const send = usePostAction(() => setText(""));
  const commentsCount = comments.data?.length;
  useEffect(() => {
    if (commentsCount === undefined) return;
    updatePost(client, postId, { commentsCount });
  }, [client, postId, commentsCount]);

  return (
    <section className="post-comments" aria-label={t.comments}>
      {comments.isPending && <Loading />}
      {comments.error && <Problem error={comments.error} retry={comments.refetch} />}
      {comments.data?.length === 0 && <p>{t.firstComment}</p>}
      {comments.data?.map(({ id, author, text, createdAt }) => (
        <div key={id} className="post-line">
          <Link href={"/profile/" + author.id} aria-label={author.firstName}>
            <Avatar user={author} size={34} />
          </Link>
          <div>
            <b>{author.firstName} {author.lastName}</b> <Time value={createdAt} />
            <p className="post-text">{text}</p>
          </div>
        </div>
      ))}
      <form className="post-line" onSubmit={(event) => {
        event.preventDefault();
        if (text.trim() && !send.isPending) send.mutate({ path, method: "POST", success: t.commentSent, body: { text } });
      }}>
        <Input
          placeholder={t.commentHint}
          aria-label={t.commentHint}
          maxLength={1000}
          value={text}
          readOnly={send.isPending}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit" size="icon" disabled={!text.trim() || send.isPending} aria-label={t.send}>
          <Send size={17} />
        </Button>
      </form>
      {send.error && <Problem error={send.error} />}
    </section>
  );
}
