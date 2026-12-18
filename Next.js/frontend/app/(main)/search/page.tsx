"use client";

import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, useMe } from "@/lib/api";
import type { Person } from "@/lib/types";
import { Loading, Problem } from "@/components/Common";
import { SearchResult, Suggestions } from "@/components/People";

export default function SearchPage() {
  const me = useMe();
  const q = useSearchParams().get("q")?.trim() || "";
  const results = useQuery({
    queryKey: ["search", q],
    queryFn: () => api<Person[]>("/users/search?" + new URLSearchParams({ q })),
    enabled: !!q && !!me.data,
  });

  return (
    <main className="columns">
      <section className="card">
        <h1>Поиск людей</h1>
        {!q && <p>Введите имя или профессию в строке поиска.</p>}
        {q && <p>Результаты по запросу «{q}»</p>}
        {q && results.isPending && <Loading />}
        {results.error && <Problem error={results.error} retry={results.refetch} />}
        {results.data?.length === 0 && (
          <p className="empty">Никого не нашли. Попробуйте другой запрос.</p>
        )}
        {results.data?.map((person) => (
          <SearchResult key={person.id} person={person} />
        ))}
      </section>
      {me.data && <Suggestions compact />}
    </main>
  );
}
