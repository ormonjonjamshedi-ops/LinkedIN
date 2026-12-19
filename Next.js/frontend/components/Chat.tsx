"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Send } from "lucide-react";
import { useLanguage } from "@/i18n/Language";
import { api } from "@/lib/api";
import type { Message, Person } from "@/lib/types";
import { PersonLink } from "./People";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Loading, Problem } from "./Common";

export default function Chat({ person, myId }: { person: Person; myId: number }) {
  const { t, formatDate } = useLanguage();
  const [text, setText] = useState("");
  const client = useQueryClient();
  const history = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const field = useRef<HTMLTextAreaElement>(null);
  const path = "/conversations/" + person.id + "/messages";
  const key = ["messages", myId, person.id];

  // Ҳар суҳбат калиди худро дорад. Ҳангоми баромадан дархости пешина қатъ мешавад.
  const messages = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => api<Message[]>(path, "GET", undefined, signal),
    refetchInterval: 4000,
    gcTime: 0,
  });

  const { mutate: markRead, error: readError } = useMutation({
    mutationFn: (lastId: number) => api(path + "/read", "PUT", { lastId }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["conversations", myId] }),
  });

  useEffect(() => {
    const last = messages.data?.findLast((item) => item.receiverId === myId && !item.read);
    if (!last || !end.current) return;

    // Паёмро танҳо вақте хондашуда мекунем, ки охири суҳбат намоён бошад.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || document.hidden) return;
      observer.disconnect();
      markRead(last.id);
    });
    const marker = end.current;
    function checkVisible() {
      observer.disconnect();
      if (!document.hidden) observer.observe(marker);
    }
    checkVisible();
    document.addEventListener("visibilitychange", checkVisible);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", checkVisible);
    };
  }, [messages.data, messages.dataUpdatedAt, myId, markRead]);

  const send = useMutation({
    mutationFn: (value: string) => api<Message>(path, "POST", { text: value }),
    onSuccess: async (message) => {
      // Пеш аз иловаи паём ҷавоби кӯҳнаи серверро бекор мекунем.
      await client.cancelQueries({ queryKey: key });
      atBottom.current = true;
      client.setQueryData<Message[]>(key, (old = []) => {
        if (old.some((item) => item.id === message.id)) return old;
        return [...old, message];
      });
      setText("");
      field.current?.focus();
      void client.invalidateQueries({ queryKey: ["conversations", myId] });
    },
    onError: () => {
      void client.invalidateQueries({ queryKey: ["conversations", myId] });
    },
  });

  useEffect(() => {
    const box = history.current;
    if (box && atBottom.current) box.scrollTop = box.scrollHeight;
  }, [messages.data]);

  return (
    <section className="chat">
      <header className="chat-heading">
        <Link href="/messages" className="icon chat-back" aria-label={t.backToChats}>
          <ArrowLeft />
        </Link>
        <PersonLink person={person} />
      </header>
      <div
        className="chat-history"
        role="log"
        aria-label={t.messages}
        ref={history}
        onScroll={(event) => {
          const box = event.currentTarget;
          atBottom.current = box.scrollHeight - box.clientHeight - box.scrollTop <= 2;
        }}
      >
        {readError && <Problem error={readError} />}
        {messages.isPending && <Loading />}
        {messages.error && <Problem error={messages.error} retry={messages.refetch} />}
        {messages.isSuccess && messages.data.length === 0 && <p className="empty">{t.startChat}</p>}
        {messages.isSuccess &&
          messages.data.map((item, index) => {
            const mine = item.senderId === myId;
            const date = new Date(item.createdAt);
            const previous = messages.data[index - 1];
            const newDay =
              !previous || new Date(previous.createdAt).toDateString() !== date.toDateString();
            // Рӯзи паём ҳам мисли соат бо вақти маҳаллӣ нишон дода мешавад.
            const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
            return (
              <div key={item.id}>
                {newDay && <div className="chat-date">{formatDate(day.toISOString())}</div>}
                <div className={mine ? "bubble mine" : "bubble"}>
                  <span className="sr-only">{mine ? t.you : person.firstName} </span>
                  {item.text}
                  <time dateTime={item.createdAt}>
                    {date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                  </time>
                </div>
              </div>
            );
          })}
        <div ref={end} aria-hidden="true" className="h-px shrink-0" />
      </div>
      <form
        className="chat-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim() && messages.isSuccess && !send.isPending) send.mutate(text.trim());
        }}
      >
        {send.error && <Problem error={send.error} />}
        <Textarea
          ref={field}
          value={text}
          rows={2}
          maxLength={2000}
          placeholder={t.messageText}
          aria-label={t.messageText}
          readOnly={send.isPending}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <Button
          size="icon-lg"
          className="rounded-full"
          aria-label={t.send}
          title={t.send}
          disabled={!text.trim() || send.isPending || !messages.isSuccess}
        >
          <Send className="size-[18px]" />
        </Button>
      </form>
    </section>
  );
}
