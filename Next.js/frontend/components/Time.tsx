import { useLanguage } from "@/i18n/Language";

export default function Time({ value }: { value: string }) {
  const { formatDate } = useLanguage();
  const date = new Date(value);
  const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return <time dateTime={value}>{formatDate(day.toISOString())} · {time}</time>;
}
