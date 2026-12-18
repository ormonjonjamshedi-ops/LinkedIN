"use client";

import Link from "next/link";
import { CheckCheck, ChevronRight } from "lucide-react";
import { Avatar, Loading, Problem } from "@/components/Common";
import Time from "@/components/Time";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/Language";
import { useNotifications } from "@/lib/notifications";
import { useSave } from "@/lib/api";
import "./notifications.css";

export default function NotificationsPage() {
  const { t } = useLanguage();
  const { data, isPending, error, refetch } = useNotifications();
  const save = useSave();
  const titles = {
    like: t.noticeLike,
    comment: t.noticeComment,
    request: t.noticeRequest,
    accepted: t.noticeAccepted,
  };

  return (
    <main data-slot="card" className="notices bg-card rounded-xl border">
      <div className="section-head">
        <h1>{t.notifications}</h1>
        {!!data?.unreadCount && (
          <Button variant="outline" disabled={save.isPending}
            onClick={() => save.mutate({ path: "/notifications/read-all", method: "PUT" })}>
            <CheckCheck size={18} /> {t.readAll}
          </Button>
        )}
      </div>
      {isPending && <Loading />}
      {error && <Problem error={error} retry={refetch} />}
      {save.error && <Problem error={save.error} />}
      {data?.items.length === 0 && <p>{t.noNotices}</p>}
      {data?.items.map(({ id, type, read, fromUser, postId, createdAt }) => (
        <Link key={id} href={postId ? "/feed?post=" + postId : "/network"}
          className={read ? "notice" : "notice unread"}>
          <Avatar user={fromUser} />
          <div>
            {!read && <span className="sr-only">{t.unread} · </span>}
            <b>{fromUser.firstName} {fromUser.lastName}</b> {titles[type]}
            <Time value={createdAt} />
          </div>
          <ChevronRight size={16} />
        </Link>
      ))}
    </main>
  );
}
