"use client";

import { Contrast } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useLanguage } from "@/i18n/Language";

const key = "skilllink-theme";

function isDark() {
  return document.documentElement.dataset.theme === "dark";
}

function applyTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.classList.toggle("dark", dark);
  window.dispatchEvent(new Event(key));
}

function subscribe(update: () => void) {
  function sync(event: StorageEvent) {
    if (event.key === key) applyTheme(event.newValue === "dark");
  }
  window.addEventListener("storage", sync);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener(key, update);
  };
}

export default function ThemeSwitch() {
  const { t } = useLanguage();
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle() {
    applyTheme(!dark);
    try {
      localStorage.setItem(key, dark ? "light" : "dark");
    } catch {
      // Если браузер запретил запись, тема действует до перезагрузки.
    }
  }

  return (
    <button
      type="button"
      className="theme-switch"
      role="switch"
      aria-checked={dark}
      aria-label={t.darkMode}
      title={dark ? t.lightMode : t.darkMode}
      onClick={toggle}
    >
      <Contrast size={20} strokeWidth={1.65} aria-hidden="true" />
    </button>
  );
}
