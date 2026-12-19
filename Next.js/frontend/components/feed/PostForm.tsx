import { useState } from "react";
import { Send } from "lucide-react";
import { useLanguage } from "@/i18n/Language";
import { usePostAction } from "@/lib/usePostAction";
import type { Person, Post } from "@/lib/types";
import { Avatar, Problem } from "../Common";
import { Button } from "../ui/button";
import ImagePicker from "../ImagePicker";
import { Textarea } from "../ui/textarea";

type Props = { user: Person; post?: Post; onDone: () => void };

export default function PostForm({ user, post, onDone }: Props) {
  const { t } = useLanguage();
  const [text, setText] = useState(post?.text || "");
  const [pickerKey, setPickerKey] = useState(0);
  const save = usePostAction(() => {
    setText("");
    setPickerKey((key) => key + 1);
    onDone();
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim() || save.isPending) return;
    save.mutate({
      path: post ? "/posts/" + post.id : "/posts",
      method: post ? "PUT" : "POST",
      success: post ? t.changesSaved : t.postPublished,
      body: new FormData(event.currentTarget),
    });
  }

  return (
    <form data-slot="card" className="bg-card border rounded-xl post-form" onSubmit={submit}>
      <div className="post-line">
        <Avatar user={user} />
        <Textarea
          name="text"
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
      {save.error && <Problem error={save.error} />}
      <div className="actions">
        <ImagePicker
          key={pickerKey}
          name="imageUrl"
          label={t.photo}
          value={post?.imageUrl}
          disabled={save.isPending}
        />
        {post && (
          <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
            {t.cancel}
          </Button>
        )}
        <Button type="submit" disabled={!text.trim() || save.isPending}>
          {save.isPending ? t.saving : post ? t.save : t.publish} <Send size={16} />
        </Button>
      </div>
    </form>
  );
}
