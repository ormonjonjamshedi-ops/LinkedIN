import { useLanguage } from "@/i18n/Language";
import { LoaderCircle, RotateCw, Undo2 } from "lucide-react";
import { useState } from "react";
import { useSave } from "@/lib/api";
import type { Person } from "@/lib/types";

export function Brand() {
  return (
    <div className="brand">
      <i>S</i>
      <span>SkillLink</span>
    </div>
  );
}

export function Loading() {
  const { t } = useLanguage();
  return (
    <div className="loading" role="status">
      <LoaderCircle size={20} />
      {t.loading}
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
      <button type="button" className={className} aria-label={label} onClick={() => setConfirming(true)}>
        {children ?? label}
      </button>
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
      <button
        type="button"
        autoFocus
        title={t.keep}
        aria-label={t.keep}
        onClick={cancel}
        disabled={save.isPending}
      >
        <Undo2 size={16} />
      </button>
      <button
        type="button"
        className="confirm-remove"
        disabled={save.isPending}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => save.mutate({ path, body, method: "DELETE" })}
      >
        {action}
      </button>
      {save.error && <Problem error={save.error} />}
    </span>
  );
}

export function Avatar({ user, size = 44 }: { user: Person; size?: number }) {
  const [failed, setFailed] = useState("");
  return (
    <span
      className={"avatar tone" + (user.id % 5)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {user.avatarUrl && user.avatarUrl !== failed ? (
        // Произвольные внешние ссылки загружаются только в браузере.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.avatarUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(user.avatarUrl)}
        />
      ) : (
        user.firstName[0] + user.lastName[0]
      )}
    </span>
  );
}
