"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { useLanguage } from "@/i18n/Language";
import { useImageSrc } from "@/lib/api";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type Props = {
  name: "avatarUrl" | "coverUrl" | "imageUrl";
  label: string;
  value?: string;
  disabled?: boolean;
};

const formats = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function ImagePicker({ name, label, value = "", disabled }: Props) {
  const { t } = useLanguage();
  const input = useRef<HTMLInputElement>(null);
  const original = useImageSrc(value);
  const [selected, setPreview] = useState<string | null>(null);
  const preview = selected ?? original ?? "";
  const [error, setError] = useState<"imageTooLarge" | "imageInvalid" | null>(null);
  const post = name === "imageUrl";

  // Пешнамоиш дар браузер мемонад. Файл танҳо бо пахши «Сабт» фиристода мешавад.
  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function select(file: File) {
    if (!formats.includes(file.type) || !file.size || file.size > 5 * 1024 * 1024) {
      if (input.current) input.current.value = "";
      setPreview(null);
      setError(file.size > 5 * 1024 * 1024 ? "imageTooLarge" : "imageInvalid");
      return;
    }
    setError(null);
    setPreview(URL.createObjectURL(file));
  }

  function remove() {
    if (input.current) input.current.value = "";
    setPreview("");
    setError(null);
  }

  return (
    <div className={post && (preview || error) ? "w-full" : "min-w-0"}>
      {!post && <div className="mb-2 text-sm font-medium">{label}</div>}
      <Input
        ref={input}
        className="hidden"
        type="file"
        name={name}
        aria-label={label}
        accept={formats.join(",")}
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) select(file);
        }}
      />
      {value && selected === "" && <input type="hidden" name={"remove_" + name} value="1" />}
      <div
        className={
          post
            ? "flex flex-wrap items-center gap-2"
            : "flex flex-wrap items-center gap-3 rounded-xl border p-3"
        }
      >
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            referrerPolicy="no-referrer"
            alt={label}
            className={
              post
                ? "max-h-72 w-full rounded-lg bg-muted object-contain"
                : name === "avatarUrl"
                  ? "size-14 rounded-full object-cover"
                  : "h-14 w-28 rounded-lg object-cover"
            }
            onError={() => {
              if (preview.startsWith("blob:")) {
                remove();
                setPreview(null);
                setError("imageInvalid");
              }
            }}
          />
        )}
        <Button
          type="button"
          variant={post ? "ghost" : "outline"}
          className="text-primary"
          aria-label={(preview ? t.replacePhoto : t.choosePhoto) + " · " + label}
          title={t.imageHint}
          disabled={disabled}
          onClick={() => input.current?.click()}
        >
          <ImagePlus />
          {preview ? t.replacePhoto : post ? t.photo : t.choosePhoto}
        </Button>
        {preview && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="ml-auto text-muted-foreground hover:text-destructive"
            title={t.delete}
            aria-label={t.delete + " · " + label}
            disabled={disabled}
            onClick={remove}
          >
            <X />
          </Button>
        )}
      </div>
      {error && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {t[error]}
        </p>
      )}
    </div>
  );
}
