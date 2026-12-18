import { useState } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import { useLanguage } from "@/i18n/Language";
import { usePostAction } from "@/lib/usePostAction";
import type { Person, Post } from "@/lib/types";
import { Avatar, Problem } from "../Common";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

type Props = { user: Person; post?: Post; onDone: () => void };

export default function PostForm({ user, post, onDone }: Props) {
  const { t } = useLanguage();
  const [text, setText] = useState(post?.text || "");
  const [imageUrl, setImageUrl] = useState(post?.imageUrl || "");
  const [showPhoto, setShowPhoto] = useState(!!post?.imageUrl);
  const save = usePostAction(() => {
    setText("");
    setImageUrl("");
    setShowPhoto(false);
    onDone();
  });

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim() || save.isPending) return;
    save.mutate({
      path: post ? "/posts/" + post.id : "/posts",
      method: post ? "PUT" : "POST",
      success: post ? t.changesSaved : t.postPublished,
      body: { text: text.trim(), imageUrl: imageUrl.trim() },
    });
  }

  return (
    <form data-slot="card" className="bg-card border rounded-xl post-form" onSubmit={submit}>
      <div className="post-line">
        <Avatar user={user} />
        <Textarea
          rows={2}
          maxLength={3000}
          required
          placeholder={t.postHint}
          aria-label={post ? t.editPost : t.postHint}
          value={text}
          readOnly={save.isPending}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      {showPhoto && (
        <div className="post-line">
          <Input
            type={imageUrl === "/cover.svg" ? "text" : "url"}
            maxLength={2048}
            placeholder="https://example.org/photo.jpg"
            aria-label={t.imageLink}
            value={imageUrl}
            readOnly={save.isPending}
            onChange={(event) => setImageUrl(event.target.value)}
          />
          <Button
            type="button"
            variant="ghost" size="icon"
            disabled={save.isPending}
            aria-label={t.delete + " · " + t.photo}
            onClick={() => { setImageUrl(""); setShowPhoto(false); }}
          >
            <X />
          </Button>
        </div>
      )}
      {save.error && <Problem error={save.error} />}
      <div className="actions">
        <Button type="button" variant="ghost" className="text-primary" aria-expanded={showPhoto} disabled={save.isPending}
          onClick={() => { setShowPhoto(!showPhoto); setImageUrl(""); }}>
          <ImagePlus size={18} /> {t.photo}
        </Button>
        {post && <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>{t.cancel}</Button>}
        <Button type="submit" disabled={!text.trim() || save.isPending}>
          {save.isPending ? t.saving : post ? t.save : t.publish} <Send size={16} />
        </Button>
      </div>
    </form>
  );
}
