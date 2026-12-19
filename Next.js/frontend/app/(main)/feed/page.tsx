"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  ArrowLeft,
  ArrowRight,
  Users,
  MapPin,
  Bell,
  MessageSquare,
  ArrowUpRight,
} from "lucide-react";
import { Avatar, Loading, Problem } from "@/components/Common";
import { RecommendedJobs } from "@/components/Jobs";
import { Suggestions } from "@/components/People";
import PostCard from "@/components/feed/PostCard";
import PostForm from "@/components/feed/PostForm";
import { useLanguage } from "@/i18n/Language";
import { api, useMe } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/lib/types";
import { usePosts } from "@/lib/usePosts";

export default function FeedPage() {
  const { t } = useLanguage();
  const me = useMe();
  const router = useRouter();
  const params = useSearchParams();
  const postId = params.get("post") || "";
  const tabs = ["allPosts", "myNetwork", "following", "popular", "myPosts", "bookmarks"] as const;
  const tab = postId ? "allPosts" : tabs.find((key) => key === params.get("tab")) || "allPosts";
  const posts = usePosts(tab, postId);

  function showTab(key: string) {
    router.replace(key === "allPosts" ? "/feed" : "/feed?tab=" + key, { scroll: false });
  }

  const profile = useQuery({
    queryKey: ["profile", String(me.data?.id)],
    queryFn: () => api<Profile>("/users/" + me.data?.id),
    enabled: !!me.data,
  });
  const user = me.data;
  if (!user) return <Loading />;
  let empty = t.noPosts;
  if (postId) empty = t.missingPost;
  else if (tab === "bookmarks") empty = t.noBookmarks;
  else if (tab === "following") empty = t.noFollowing;
  return (
    <main className="columns">
      <div className="stack feed">
        {postId ? (
          <Link className="text-btn" href="/feed">
            <ArrowLeft size={17} /> {t.allPosts}
          </Link>
        ) : (
          <>
            <section className="feed-hero border rounded-xl">
              <h1>
                {t.career}
                <br />
                <em>{t.connect}</em>
              </h1>
              <div className="actions">
                <Button size="lg" asChild>
                  <Link href="/jobs">
                    {t.findJobs} <ArrowRight size={16} />
                  </Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <Link href="/network">
                    <Users size={16} /> {t.growNetwork}
                  </Link>
                </Button>
              </div>
            </section>
            <PostForm user={user} onDone={() => showTab("allPosts")} />
            <div className="feed-tabs" role="group" aria-label={t.feed}>
              {tabs.map((key) => (
                <button key={key} aria-pressed={tab === key} onClick={() => showTab(key)}>
                  {key === "bookmarks" && <Bookmark size={15} className="mr-1 inline" />}
                  {t[key]}
                </button>
              ))}
            </div>
          </>
        )}
        {posts.isPending && <Loading card />}
        {posts.error && <Problem error={posts.error} retry={posts.refetch} />}
        {posts.isSuccess && !posts.items.length && (
          <Card>
            <p>{empty}</p>
          </Card>
        )}
        {posts.items.map((post) => (
          <PostCard
            key={(postId || "feed") + "-" + post.id + "-" + (post.sharedBy?.id || 0)}
            post={post}
            myId={user.id}
            openComments={!!postId}
          />
        ))}
        {posts.hasNextPage && (
          <Button variant="outline" disabled={posts.isFetching} onClick={() => posts.fetchNextPage()}>
            {t.morePosts}
          </Button>
        )}
      </div>
      <aside className="stack">
        <Card className="feed-profile">
          <div className="feed-profile-cover" />
          <Link href={"/profile/" + user.id} className="feed-profile-person">
            <Avatar user={user} size={66} />
            <b>
              {user.firstName} {user.lastName}
            </b>
            <p>{user.headline}</p>
          </Link>
          {user.location && (
            <p className="feed-location">
              <MapPin size={14} />
              {user.location}
            </p>
          )}
          <div className="feed-stats">
            <Link href="/network">
              <b>{profile.data?.connectionsCount ?? "—"}</b>
              <span>{t.feedContacts}</span>
            </Link>
            <button onClick={() => showTab("myPosts")}>
              <b>{posts.published ?? "—"}</b>
              <span>{t.feedPublished}</span>
            </button>
          </div>
          <Button asChild variant="outline">
            <Link href={"/profile/" + user.id}>
              {t.feedOpenProfile}
              <ArrowUpRight size={14} />
            </Link>
          </Button>
        </Card>
        <Card className="feed-activity">
          <h2>{t.feedActivity}</h2>
          <Link href="/messages">
            <MessageSquare size={18} />
            {t.feedMessages}
            <ArrowRight size={15} />
          </Link>
          <Link href="/notifications">
            <Bell size={18} />
            {t.feedNotifications}
            <ArrowRight size={15} />
          </Link>
        </Card>
        <Suggestions compact />
        <RecommendedJobs />
      </aside>
    </main>
  );
}
