import { useState } from "react";
import { Heart, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { useLanguage } from "@/i18n/Language";
import { usePostAction } from "@/lib/usePostAction";
import type { Post } from "@/lib/types";
import { Problem } from "../Common";
import { PersonLink } from "../People";
import Time from "../Time";
import Comments from "./Comments";
import PostForm from "./PostForm";
import { Button } from "../ui/button";

type Props = { post: Post; myId: number; openComments?: boolean };

export default function PostCard({ post, myId, openComments = false }: Props) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [showComments, setShowComments] = useState(openComments);
  const [failedImage, setFailedImage] = useState("");
  const like = usePostAction();
  const remove = usePostAction();
  const [confirm, setConfirm] = useState(false);
  const path = "/posts/" + post.id;

  if (editing) {
    return <PostForm user={post.author} post={post} onDone={() => setEditing(false)} />;
  }

  return (
    <article data-slot="card" className="bg-card border rounded-xl post">
      <header className="post-line">
        <div>
          <PersonLink person={post.author} />
          <div className="post-date">
            <Time value={post.createdAt} /> {post.createdAt !== post.updatedAt && "· " + t.edited}
          </div>
        </div>
        {post.author.id === myId && (
          <div className="post-tools">
            <Button variant="ghost" size="icon-sm" aria-label={t.editPost} title={t.editPost} onClick={() => setEditing(true)}>
              <Pencil />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={t.deletePost} title={t.deletePost}
              onClick={() => setConfirm(!confirm)} disabled={remove.isPending}>
              <Trash2 />
            </Button>
          </div>
        )}
      </header>
      {confirm && (
        <div className="remove-actions">
          <Button size="sm" variant="outline" disabled={remove.isPending} onClick={() => setConfirm(false)}>{t.keep}</Button>
          <Button variant="destructive" size="sm" disabled={remove.isPending}
            onClick={() => remove.mutate({ path, method: "DELETE" })}>{t.delete}</Button>
        </div>
      )}
      {remove.error && <Problem error={remove.error} />}
      <p className="post-text">{post.text}</p>
      {post.imageUrl && (failedImage === post.imageUrl ? <p>{t.brokenImage}</p> : (
        // Внешние фото по ссылке загружаются в браузере.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="post-image" src={post.imageUrl} alt={t.photo} loading="lazy"
          referrerPolicy="no-referrer" onError={() => setFailedImage(post.imageUrl)} />
      ))}
      <footer>
        <button
          aria-pressed={post.likedByMe}
          aria-label={(post.likedByMe ? t.unlike : t.like) + " · " + post.likesCount}
          disabled={like.isPending}
          onClick={() => like.mutate({ path: path + "/like", method: "POST" })}
        >
          <Heart size={19} fill={post.likedByMe ? "currentColor" : "none"} /> {post.likesCount}
        </button>
        <button aria-expanded={showComments} aria-label={t.comments + " · " + post.commentsCount}
          onClick={() => setShowComments(!showComments)}>
          <MessageCircle size={19} /> {post.commentsCount}
        </button>
      </footer>
      {like.error && <Problem error={like.error} />}
      {showComments && <Comments postId={post.id} />}
    </article>
  );
}
