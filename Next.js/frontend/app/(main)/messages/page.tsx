"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Avatar, Loading, Problem } from "@/components/Common";
import Chat from "@/components/Chat";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/i18n/Language";
import { api, useMe } from "@/lib/api";
import type { Conversation } from "@/lib/types";
import "./messages.css";

export default function MessagesPage() {
  const { t } = useLanguage();
  const me = useMe();
  const selectedId = useSearchParams().get("userId");
  const conversations = useQuery({
    queryKey: ["conversations", me.data?.id],
    queryFn: ({ signal }) => api<Conversation[]>("/conversations", "GET", undefined, signal),
    enabled: !!me.data,
    // Header ҳар 4 сония ҳамин рӯйхат ва шумораи паёмҳоро нав мекунад.
    staleTime: 4000,
  });

  const user = me.data;
  if (conversations.isPending || !user) return <Loading />;
  if (conversations.error && !conversations.data) {
    return <Problem error={conversations.error} retry={conversations.refetch} />;
  }

  // Агар робита қатъ шавад, ҳамсуҳбат аз рӯйхат мебарояд ва чат баста мешавад.
  const selected = conversations.data.find((person) => String(person.id) === selectedId);

  return (
    <main>
      <Card className={selectedId ? "inbox conversation-open" : "inbox"}>
        <section className="inbox-list">
          <h1>{t.messages}</h1>
          {conversations.error && <Problem error={conversations.error} retry={conversations.refetch} />}
          {conversations.data.length === 0 && (
            <div className="no-contacts">
              <p>{t.noContacts}</p>
              <Link className="text-btn" href="/network">
                {t.network}
              </Link>
            </div>
          )}
          {conversations.data.map((person) => {
            const last = person.lastMessage;
            return (
              <Link
                href={"/messages?userId=" + person.id}
                key={person.id}
                className="conversation"
                aria-current={person.id === selected?.id ? "page" : undefined}
              >
                <Avatar user={person} />
                <div>
                  <b>
                    {person.firstName} {person.lastName}
                  </b>
                  <p>
                    {last?.senderId === user.id && t.you + " · "}
                    {last ? last.text : t.startChat}
                  </p>
                </div>
                {!!person.unreadCount && <span className="chat-count" aria-label={t.unread}>{person.unreadCount}</span>}
              </Link>
            );
          })}
        </section>
        {selected ? (
          <Chat key={selected.id} person={selected} myId={user.id} />
        ) : (
          <section className="chat-placeholder">
            <span className="flex size-16 items-center justify-center rounded-full bg-blue-50 text-primary">
              <MessageCircle size={32} />
            </span>
            <h2>{selectedId ? t.chatBlocked : t.selectChat}</h2>
            {selectedId ? (
              <Link className="text-btn" href="/messages">
                <ArrowLeft size={16} /> {t.backToChats}
              </Link>
            ) : (
              <p>{conversations.data.length ? t.chatHint : t.noContacts}</p>
            )}
          </section>
        )}
      </Card>
    </main>
  );
}
