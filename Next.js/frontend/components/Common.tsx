import { useLanguage } from "@/i18n/Language";
import { LoaderCircle, RotateCw } from "lucide-react";
import { useState } from "react";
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
