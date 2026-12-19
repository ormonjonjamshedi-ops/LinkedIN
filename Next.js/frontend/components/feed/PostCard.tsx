import { useState } from "react";
import Link from "next/link";
import { Bookmark, Repeat2, Heart, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { useLanguage } from "@/i18n/Language";
import { useImageSrc } from "@/lib/api";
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
  const bookmark = usePostAction();
  const repost = usePostAction();
  const saveLabel = post.bookmarkedByMe ? t.unbookmarkPost : t.bookmarkPost;
  const repostLabel = post.repostedByMe ? t.undoRepost : t.repost;
  const remove = usePostAction();
  const [confirm, setConfirm] = useState(false);
  const path = "/posts/" + post.id;
  const photo = useImageSrc(post.imageUrl);

  if (editing) {
    return <PostForm user={post.author} post={post} onDone={() => setEditing(false)} />;
  }

  return (
    <article data-slot="card" className="bg-card border rounded-xl post">
      {post.sharedBy && post.sharedAt && (
        <div className="mb-4 flex flex-wrap items-center gap-2 border-b pb-3 text-xs text-muted-foreground">
          <Repeat2 size={16} />
          <Link href={"/profile/" + post.sharedBy.id} className="font-medium hover:underline">
            {t.sharedBy} · {post.sharedBy.firstName} {post.sharedBy.lastName}
          </Link>
          <Time value={post.sharedAt} />
          <Link href={"/feed?post=" + post.id} className="ml-auto text-primary hover:underline">
            {t.originalPost}
          </Link>
        </div>
      )}
      <header className="post-line">
        <div>
          <PersonLink person={post.author} />
          <div className="post-date">
            <Time value={post.createdAt} /> {post.createdAt !== post.updatedAt && "· " + t.edited}
          </div>
        </div>
        {!post.sharedBy && post.author.id === myId && (
          <div className="post-tools">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t.editPost}
              title={t.editPost}
              onClick={() => setEditing(true)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t.deletePost}
              title={t.deletePost}
              onClick={() => setConfirm(!confirm)}
              disabled={remove.isPending}
            >
              <Trash2 />
            </Button>
          </div>
        )}
      </header>
      {confirm && (
        <div className="remove-actions">
          <Button
            size="sm"
            variant="outline"
            disabled={remove.isPending}
            onClick={() => setConfirm(false)}
          >
            {t.keep}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={remove.isPending}
            onClick={() => remove.mutate({ path, method: "DELETE", success: t.postDeleted })}
          >
            {t.delete}
          </Button>
        </div>
      )}
      {remove.error && <Problem error={remove.error} />}
      <p className="post-text">{post.text}</p>
      {post.imageUrl && photo !== "" &&
        (!photo || failedImage === post.imageUrl ? (
          <p>{t.brokenImage}</p>
        ) : (
          // Внешние фото по ссылке загружаются в браузере.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="post-image"
            src={photo}
            alt={t.photo}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailedImage(post.imageUrl)}
          />
        ))}
      <footer>
        <button
          aria-pressed={post.likedByMe}
          aria-label={(post.likedByMe ? t.unlike : t.like) + " · " + post.likesCount}
          disabled={like.isPending}
          onClick={() => like.mutate({ path: path + "/like", method: "POST", success: t.actionDone })}
        >
          <Heart size={19} fill={post.likedByMe ? "currentColor" : "none"} /> {post.likesCount}
        </button>
        <button
          aria-expanded={showComments}
          aria-label={t.comments + " · " + post.commentsCount}
          onClick={() => setShowComments(!showComments)}
        >
          <MessageCircle size={19} /> {post.commentsCount}
        </button>
        <button
          aria-pressed={post.repostedByMe}
          aria-label={repostLabel + " · " + post.repostsCount}
          title={repostLabel}
          disabled={repost.isPending}
          onClick={() =>
            repost.mutate({
              path: path + "/repost",
              method: post.repostedByMe ? "DELETE" : "PUT",
              success: post.repostedByMe ? t.repostUndone : t.reposted,
            })
          }
        >
          <Repeat2 size={19} /> {post.repostsCount}
        </button>
        <button
          className="ml-auto"
          aria-pressed={post.bookmarkedByMe}
          aria-label={saveLabel}
          title={saveLabel}
          disabled={bookmark.isPending}
          onClick={() =>
            bookmark.mutate({
              path: path + "/bookmark",
              method: post.bookmarkedByMe ? "DELETE" : "PUT",
              success: post.bookmarkedByMe ? t.postUnsaved : t.postSaved,
            })
          }
        >
          <Bookmark size={19} fill={post.bookmarkedByMe ? "currentColor" : "none"} />
        </button>
      </footer>
      {like.error && <Problem error={like.error} />}
      {showComments && <Comments postId={post.id} />}
    </article>
  );
}
