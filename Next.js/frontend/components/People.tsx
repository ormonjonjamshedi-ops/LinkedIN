"use client";

import Link from "next/link";
import { ArrowUpRight, Check, UserPlus, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api, useMe, useSave } from "@/lib/api";
import type { Person, Profile } from "@/lib/types";
import { Avatar, Loading, Problem } from "./Common";

export function PersonLink({ person }: { person: Person }) {
  return (
    <Link className="person" href={"/profile/" + person.id}>
      <Avatar user={person} />
      <div>
        <b>
          {person.firstName} {person.lastName}
        </b>
        <p>{person.headline}</p>
      </div>
    </Link>
  );
}

export function AddContact({ person, small = false }: { person: Person; small?: boolean }) {
  const save = useSave();
  return (
    <div>
      <button
        className={small ? "icon add-contact" : "btn primary"}
        aria-label={"Добавить в контакты: " + person.firstName}
        disabled={save.isPending}
        onClick={() => save.mutate({ path: "/connections/" + person.id, method: "POST" })}
      >
        <UserPlus size={17} />
        {!small && "Добавить в контакты"}
      </button>
      {save.error && <Problem error={save.error} />}
    </div>
  );
}

export function Answer({ id }: { id: number }) {
  const save = useSave();
  const path = "/connections/" + id;
  return (
    <div>
      <div className="actions">
        <button
          className="btn primary"
          disabled={save.isPending}
          onClick={() => save.mutate({ path: path + "/accept", method: "PUT" })}
        >
          <Check size={16} /> Принять
        </button>
        <button
          className="btn"
          disabled={save.isPending}
          onClick={() => save.mutate({ path: path + "/decline", method: "PUT" })}
        >
          <X size={16} /> Отклонить
        </button>
      </div>
      {save.error && <Problem error={save.error} />}
    </div>
  );
}

export function RemoveContact({ id, pending = false }: { id: number; pending?: boolean }) {
  const save = useSave();
  return (
    <div>
      <button
        className="btn"
        disabled={save.isPending}
        onClick={() => {
          if (window.confirm(pending ? "Отменить заявку?" : "Удалить из контактов?")) {
            save.mutate({ path: "/connections/" + id, method: "DELETE" });
          }
        }}
      >
        {pending ? "Отменить заявку" : "Удалить контакт"}
      </button>
      {save.error && <Problem error={save.error} />}
    </div>
  );
}

export function ConnectionActions({ profile }: { profile: Profile }) {
  const link = profile.connection;
  if (!link) return <AddContact person={profile} />;
  if (link.status === "accepted")
    return (
      <div className="actions">
        <span className="status">
          <Check size={16} /> В контактах
        </span>
        {process.env.NEXT_PUBLIC_CHAT_ENABLED === "true" && (
          <Link className="btn primary" href={"/messages?userId=" + profile.id}>
            Написать
          </Link>
        )}
        <RemoveContact id={link.id} />
      </div>
    );
  if (link.senderId === profile.id) return <Answer id={link.id} />;
  return (
    <div className="actions">
      <span className="status">Заявка отправлена</span>
      <RemoveContact id={link.id} pending />
    </div>
  );
}

export function Suggestions({ compact = false }: { compact?: boolean }) {
  const me = useMe();
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["suggestions"],
    queryFn: () => api<Person[]>("/users/suggestions"),
    enabled: !!me.data,
  });
  return (
    <section className="card">
      <div className="section-head">
        <h2>Возможные знакомые</h2>
      </div>
      {isPending && <Loading />}
      {error && <Problem error={error} retry={refetch} />}
      {data?.length === 0 && <p>Пока нет новых рекомендаций.</p>}
      {(compact ? data?.slice(0, 3) : data)?.map((person) => (
        <div className="row" key={person.id}>
          <PersonLink person={person} />
          <AddContact person={person} small={compact} />
        </div>
      ))}
    </section>
  );
}

export function SearchResult({ person }: { person: Person }) {
  return (
    <div className="row">
      <PersonLink person={person} />
      <Link className="icon" aria-label={"Профиль: " + person.firstName} href={"/profile/" + person.id}>
        <ArrowUpRight />
      </Link>
    </div>
  );
}
