"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { Globe } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ru from "./ru.json";
import en from "./en.json";
import tj from "./tj.json";

const languages = ["ru", "en", "tj"] as const;
type Language = (typeof languages)[number];
const dictionaries: Record<Language, typeof ru> = { ru, en, tj };
const names = { ru: "Русский", en: "English", tj: "Тоҷикӣ" };
const tajikMonths = [
  "январи",
  "феврали",
  "марти",
  "апрели",
  "майи",
  "июни",
  "июли",
  "августи",
  "сентябри",
  "октябри",
  "ноябри",
  "декабри",
];
const LanguageContext = createContext<Language>("ru");
const storageKey = "skilllink-language";

function readLanguage(): Language {
  const saved = localStorage.getItem(storageKey);
  return saved === "en" || saved === "tj" ? saved : "ru";
}

// Дар як равзана тугма ва дар равзанаҳои дигар storage забонро нав мекунанд.
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(storageKey, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(storageKey, update);
  };
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore(subscribe, readLanguage, () => "ru" as const);
  const t = dictionaries[language];

  useEffect(() => {
    // TJ дар меню, tg рамзи стандартии забони тоҷикӣ дар HTML аст.
    document.documentElement.lang = language === "tj" ? "tg" : language;

    function showValidation(event: Event) {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
      const problem = field.validity;
      let message = t.invalid;
      if (problem.valueMissing) message = t.required;
      else if (problem.tooShort) message = t.passwordHint;
      else if (field.type === "email") message = t.emailInvalid;
      else if (field.type === "url") message = t.urlInvalid;
      field.setCustomValidity(message);
    }

    function clearValidation(event: Event) {
      const field = event.target;
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
        field.setCustomValidity("");
      }
    }

    document.addEventListener("invalid", showValidation, true);
    document.addEventListener("input", clearValidation);
    return () => {
      document.removeEventListener("invalid", showValidation, true);
      document.removeEventListener("input", clearValidation);
    };
  }, [language, t]);

  return (
    <LanguageContext.Provider value={language}>
      <title>{t.title}</title>
      <meta name="description" content={t.meta} />
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const language = useContext(LanguageContext);
  const t = dictionaries[language];

  function formatDate(value: string, monthOnly = false) {
    const date = new Date(value);
    // Баъзе браузерҳо барои tg-TJ номҳои русии моҳҳоро нишон медиҳанд.
    if (language === "tj") {
      const day = monthOnly ? "" : date.getUTCDate() + " ";
      return day + tajikMonths[date.getUTCMonth()] + " " + date.getUTCFullYear();
    }
    return date.toLocaleDateString(language === "en" ? "en-US" : "ru-RU", {
      timeZone: "UTC",
      year: "numeric",
      month: "short",
      day: monthOnly ? undefined : "numeric",
    });
  }

  // Тарҷума танҳо ҳангоми намоиш. Дар база матни аслӣ мемонад.
  function sample(value: string) {
    const lookup: Record<string, string> = t.samples;
    return Object.hasOwn(lookup, value) ? lookup[value] : value;
  }

  function errorText(error: Error) {
    const lookup: Record<string, string> = t.errors;
    return Object.hasOwn(lookup, error.message) ? lookup[error.message] : t.requestError;
  }

  return { language, t, formatDate, sample, errorText };
}

export function LanguageSwitcher() {
  const { language, t } = useLanguage();

  function choose(code: string) {
    localStorage.setItem(storageKey, code);
    window.dispatchEvent(new Event(storageKey));
  }

  return (
    <Select value={language} onValueChange={choose}>
      <SelectTrigger aria-label={t.language} className="language-select">
        <Globe aria-hidden="true" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="end" sideOffset={6}>
        {languages.map((code) => (
          <SelectItem key={code} value={code} lang={code === "tj" ? "tg" : code}>
            {names[code]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
