"use client";

import { Card } from "@/components/ui/card";
import { useLanguage } from "@/i18n/Language";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, useMe } from "@/lib/api";
import type { Person } from "@/lib/types";
import { Loading, Problem } from "@/components/Common";
import { SearchResult, Suggestions } from "@/components/People";

export default function SearchPage() {
  const { t } = useLanguage();
  const me = useMe();
  const q = useSearchParams().get("q")?.trim() || "";
  const results = useQuery({
    queryKey: ["search", q],
    queryFn: () => api<Person[]>("/users/search?" + new URLSearchParams({ q })),
    enabled: !!q && !!me.data,
  });

  return (
    <main className="columns">
      <Card>
        <h1>{t.searchTitle}</h1>
        {!q && <p>{t.searchHint}</p>}
        {q && <p>{t.results.replace("{query}", () => q)}</p>}
        {q && results.isPending && <Loading />}
        {results.error && <Problem error={results.error} retry={results.refetch} />}
        {results.data?.length === 0 && <p className="empty">{t.noResults}</p>}
        {results.data?.map((person) => (
          <SearchResult key={person.id} person={person} />
        ))}
      </Card>
      {me.data && (
        <aside>
          <Suggestions compact />
        </aside>
      )}
    </main>
  );
}
