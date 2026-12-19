"use client";

import { Card } from "@/components/ui/card";
import { useLanguage } from "@/i18n/Language";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, useMe } from "@/lib/api";
import PostCard from "@/components/feed/PostCard";
import type { Person } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { usePosts } from "@/lib/usePosts";
import { Loading, Problem } from "@/components/Common";
import { SearchResult, Suggestions } from "@/components/People";

export default function SearchPage() {
  const { t } = useLanguage();
  const { data: user } = useMe();
  const q = useSearchParams().get("q")?.trim() || "";
  const query = new URLSearchParams({ q });
  const results = useQuery({
    queryKey: ["search", q],
    queryFn: ({ signal }) => api<Person[]>("/users/search?" + query, "GET", undefined, signal),
    enabled: !!q && !!user,
  });

  const posts = usePosts("search", "", q);

  return (
    <main className="columns">
      <div className="stack feed">
        <Card>
          <h1>{t.searchTitle}</h1>
          {!q && <p>{t.searchHint}</p>}
          {q && <p>{t.results.replace("{query}", () => q)}</p>}
          {q && (
            <h2 className="mt-4">
              {t.peopleResults} <span className="count">{results.data?.length ?? "…"}</span>
            </h2>
          )}
          {q && results.isPending && <Loading />}
          {results.error && <Problem error={results.error} retry={results.refetch} />}
          {results.data?.length === 0 && <p className="empty">{t.noResults}</p>}
          {results.data?.map((person) => (
            <SearchResult key={person.id} person={person} />
          ))}
        </Card>
        {q && user && (
          <>
            <h2>
              {t.postResults} <span className="count">{posts.total ?? "…"}</span>
            </h2>
            {posts.isPending && <Loading card />}
            {posts.error && <Problem error={posts.error} retry={posts.refetch} />}
            {posts.total === 0 && (
              <Card>
                <p>{t.noResults}</p>
              </Card>
            )}
            {posts.items.map((post) => (
              <PostCard key={post.id} post={post} myId={user.id} />
            ))}
            {posts.hasNextPage && (
              <Button variant="outline" disabled={posts.isFetching} onClick={() => posts.fetchNextPage()}>
                {t.morePosts}
              </Button>
            )}
          </>
        )}
      </div>
      {user && (
        <aside>
          <Suggestions compact />
        </aside>
      )}
    </main>
  );
}
