"use client";

import { Card } from "@/components/ui/card";
import { useLanguage } from "@/i18n/Language";
import { useQuery } from "@tanstack/react-query";
import { api, useMe } from "@/lib/api";
import type { Contact } from "@/lib/types";
import { Loading, Problem } from "@/components/Common";
import { Answer, MessageLink, PersonLink, RemoveContact, Suggestions } from "@/components/People";

export default function Network() {
  const { t } = useLanguage();
  const me = useMe();
  const requests = useQuery({
    queryKey: ["requests"],
    queryFn: () => api<Contact[]>("/connections/requests"),
    enabled: !!me.data,
  });
  const contacts = useQuery({
    queryKey: ["contacts"],
    queryFn: () => api<Contact[]>("/connections"),
    enabled: !!me.data,
    staleTime: 0,
    refetchInterval: 4000,
  });

  return (
    <main className="columns network-page">
      <div className="stack">
        <h1>{t.network}</h1>
        <Card>
          <h2>{t.incoming}</h2>
          {requests.isPending && <Loading />}
          {requests.error && <Problem error={requests.error} retry={requests.refetch} />}
          {!requests.data?.length && requests.isSuccess && <p>{t.noRequests}</p>}
          {requests.data?.map((person) => (
            <div className="row" key={person.id}>
              <PersonLink person={person} />
              <Answer id={person.connectionId} />
            </div>
          ))}
        </Card>
        <Card>
          <h2 aria-live="polite">
            {t.myContacts} {contacts.data && <span className="count">{contacts.data.length}</span>}
          </h2>
          {contacts.isPending && <Loading />}
          {contacts.error && <Problem error={contacts.error} retry={contacts.refetch} />}
          {contacts.data?.length === 0 && <p>{t.emptyContacts}</p>}
          {contacts.data?.map((person) => (
            <div className="row" key={person.id}>
              <PersonLink person={person} />
              <div className="actions">
                <MessageLink person={person} />
                <RemoveContact id={person.connectionId} />
              </div>
            </div>
          ))}
        </Card>
      </div>
      <aside>
        <Suggestions compact />
      </aside>
    </main>
  );
}
