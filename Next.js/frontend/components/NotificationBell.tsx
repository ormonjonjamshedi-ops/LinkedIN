import Link from "next/link";
import { Bell } from "lucide-react";
import { usePathname } from "next/navigation";
import { useNotifications } from "@/lib/notifications";
import { useLanguage } from "@/i18n/Language";

export default function NotificationBell() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const { data } = useNotifications();
  const count = data?.unreadCount || 0;
  return (
    <Link
      href="/notifications"
      className="icon notification-link"
      aria-current={pathname === "/notifications" ? "page" : undefined}
      aria-label={t.notifications + (count ? " · " + count : "")}
      title={t.notifications}
    >
      <Bell />
      {count > 0 && <b>{count > 99 ? "99+" : count}</b>}
    </Link>
  );
}
