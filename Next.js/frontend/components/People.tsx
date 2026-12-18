"use client";

import { useLanguage } from "@/i18n/Language";
import Link from "next/link";
import { ArrowUpRight, Check, MessageCircle, UserPlus, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api, useMe, useSave } from "@/lib/api";
import type { Person, Profile } from "@/lib/types";
import { Avatar, Loading, Problem, RemoveButton } from "./Common";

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
  const { t } = useLanguage();
  const save = useSave();
  return (
    <div>
      <Button
        variant={small ? "outline" : "default"}
        size={small ? "icon" : "default"}
        className={small ? "add-contact" : ""}
        aria-label={t.addContact + ": " + person.firstName}
        disabled={save.isPending}
        onClick={() => save.mutate({ path: "/connections/" + person.id, method: "POST" })}
      >
        <UserPlus size={17} />
        {!small && t.addContact}
      </Button>
      {save.error && <Problem error={save.error} />}
    </div>
  );
}

export function Answer({ id }: { id: number }) {
  const { t } = useLanguage();
  const save = useSave();
  const path = "/connections/" + id;
  return (
    <div>
      <div className="actions">
        <Button
          disabled={save.isPending}
          onClick={() => save.mutate({ path: path + "/accept", method: "PUT" })}
        >
          <Check size={16} /> {t.accept}
        </Button>
        <Button
          variant="outline"
          disabled={save.isPending}
          onClick={() => save.mutate({ path: path + "/decline", method: "PUT" })}
        >
          <X size={16} /> {t.decline}
        </Button>
      </div>
      {save.error && <Problem error={save.error} />}
    </div>
  );
}

export function RemoveContact({ id, pending = false }: { id: number; pending?: boolean }) {
  const { t } = useLanguage();
  const action = pending ? t.cancel : t.remove;
  return (
    <RemoveButton
      path={"/connections/" + id}
      className="remove-contact"
      label={action}
      action={action}
    />
  );
}

export function MessageLink({ person }: { person: Person }) {
  const { t } = useLanguage();
  // Ба чат ID-и шахсро мефиристем. ID-и робита танҳо барои тағйири тамос аст.
  return (
    <Button asChild>
      <Link
        href={"/messages?userId=" + person.id}
        aria-label={t.message + " · " + person.firstName + " " + person.lastName}
      >
        <MessageCircle size={17} /> {t.message}
      </Link>
    </Button>
  );
}

export function ConnectionActions({ profile }: { profile: Profile }) {
  const { t } = useLanguage();
  const link = profile.connection;
  if (!link) return <AddContact person={profile} />;
  if (link.status === "accepted")
    return (
      <div className="actions">
        <span className="status">
          <Check size={16} /> {t.connected}
        </span>
        <MessageLink person={profile} />
        <RemoveContact id={link.id} />
      </div>
    );
  if (link.senderId === profile.id) return <Answer id={link.id} />;
  return (
    <div className="actions">
      <span className="status">{t.sent}</span>
      <RemoveContact id={link.id} pending />
    </div>
  );
}

export function Suggestions({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();
  const me = useMe();
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["suggestions"],
    queryFn: () => api<Person[]>("/users/suggestions"),
    enabled: !!me.data,
  });
  return (
    <Card className="suggestions">
      <div className="section-head">
        <h2>{t.suggestions}</h2>
      </div>
      {isPending && <Loading />}
      {error && <Problem error={error} retry={refetch} />}
      {data?.length === 0 && <p>{t.emptySuggestions}</p>}
      {(compact ? data?.slice(0, 3) : data)?.map((person) => (
        <div className="row" key={person.id}>
          <PersonLink person={person} />
          <AddContact person={person} small={compact} />
        </div>
      ))}
    </Card>
  );
}

export function SearchResult({ person }: { person: Person }) {
  const { t } = useLanguage();
  return (
    <div className="row">
      <PersonLink person={person} />
      <Link
        className="icon"
        aria-label={t.profile + ": " + person.firstName}
        href={"/profile/" + person.id}
      >
        <ArrowUpRight />
      </Link>
    </div>
  );
}
