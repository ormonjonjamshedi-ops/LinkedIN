import { useLanguage } from "@/i18n/Language";
import { Skeleton } from "./ui/skeleton";
import { RotateCw, Undo2 } from "lucide-react";
import { useState } from "react";
import { Avatar as Photo, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useImageSrc, useSave } from "@/lib/api";
import type { Person } from "@/lib/types";

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark" aria-hidden="true" />
      SkillLink
    </span>
  );
}

export function Loading({ card = false }: { card?: boolean }) {
  const { t } = useLanguage();
  return (
    <div
      role="status"
      className={card ? "rounded-xl border bg-card p-5" : "w-full max-w-3xl py-4 mx-auto"}
    >
      <span className="sr-only">{t.loading}</span>
      <div className="flex items-center gap-3">
        <Skeleton className="size-11 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-2/5" />
          <Skeleton className="h-3 w-1/4" />
        </div>
      </div>
      {card && (
        <div className="mt-5 space-y-2.5">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="mt-5 h-8 w-1/3" />
        </div>
      )}
    </div>
  );
}

export function Problem({ error, retry }: { error: Error; retry?: () => void }) {
  const { t, errorText } = useLanguage();
  return (
    <div role="alert" className="problem">
      {errorText(error)}
      {retry && (
        <button type="button" onClick={() => retry()}>
          <RotateCw size={15} /> {t.retry}
        </button>
      )}
    </div>
  );
}

type RemoveProps = {
  path: string;
  body?: { skill: string };
  className: string;
  label: string;
  action: string;
  children?: React.ReactNode;
};

// Тасдиқ дар ҳамон сатр пайдо мешавад. Танҳо тугмаи сурх дархости ҳазф мефиристад.
export function RemoveButton({ path, body, className, label, action, children }: RemoveProps) {
  const { t } = useLanguage();
  const [confirming, setConfirming] = useState(false);
  const save = useSave(() => setConfirming(false));

  function cancel() {
    if (save.isPending) return;
    save.reset();
    setConfirming(false);
  }

  if (!confirming) {
    return (
      <Button
        type="button"
        variant={children ? "ghost" : "outline"}
        size={children ? "icon-sm" : "default"}
        className={className}
        aria-label={label}
        onClick={() => setConfirming(true)}
      >
        {children ?? label}
      </Button>
    );
  }

  return (
    <span
      className="remove-actions"
      role="group"
      aria-label={label}
      onKeyDown={(event) => {
        if (event.key === "Escape") cancel();
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) cancel();
      }}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        type="button"
        autoFocus
        title={t.keep}
        aria-label={t.keep}
        onClick={cancel}
        disabled={save.isPending}
      >
        <Undo2 size={16} />
      </Button>
      <Button
        variant="destructive"
        size="sm"
        type="button"
        className="confirm-remove"
        disabled={save.isPending}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => save.mutate({ path, body, method: "DELETE" })}
      >
        {action}
      </Button>
      {save.error && <Problem error={save.error} />}
    </span>
  );
}

// Барои ҳисобҳои намунавӣ аксҳои маҳаллӣ дорем. Акси интихобкардаи корбар аввал меояд.
export function Avatar({ user, size = 44 }: { user: Person; size?: number }) {
  const demo = user.id <= 5 ? "/people/" + user.id + ".webp" : "";
  const photo = useImageSrc(user.avatarUrl || demo);

  return (
    <Photo aria-hidden="true" style={{ width: size, height: size }}>
      {photo && <AvatarImage alt="" src={photo} className="object-cover" referrerPolicy="no-referrer" />}
      <AvatarFallback
        className="bg-blue-100 font-semibold tracking-tight text-blue-800"
        style={{ fontSize: size * 0.35 }}
      >
        {user.firstName[0]}
        {user.lastName[0]}
      </AvatarFallback>
    </Photo>
  );
}
