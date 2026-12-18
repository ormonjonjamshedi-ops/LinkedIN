"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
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
import type { Contact, Post, Profile } from "@/lib/types";

export default function FeedPage() {
  const { t } = useLanguage();
  const me = useMe();
  const postId = useSearchParams().get("post");
  const tabs = ["allPosts", "myNetwork", "following", "popular", "myPosts", "bookmarks"] as const;
  const [tab, setTab] = useState<(typeof tabs)[number]>("allPosts");
  const [limit, setLimit] = useState(5);
  const posts = useQuery({
    queryKey: ["posts", me.data?.id],
    queryFn: () => api<Post[]>("/posts"),
    enabled: !!me.data,
    staleTime: 0,
    refetchInterval: 15000,
  });
  const contacts = useQuery({
    queryKey: ["contacts"],
    queryFn: () => api<Contact[]>("/connections"),
    enabled: !!me.data && tab === "myNetwork",
    staleTime: 0,
  });

  const profile = useQuery({
    queryKey: ["profile", me.data?.id],
    queryFn: () => api<Profile>("/users/" + me.data?.id),
    enabled: !!me.data,
  });
  const user = me.data;
  if (!user) return <Loading />;
  const all = posts.data || [];
  const originals = all.filter((post) => !post.sharedBy);
  let visible = all;
  if (postId) {
    visible = originals.filter((post) => post.id === Number(postId));
  } else if (tab === "bookmarks") {
    visible = originals.filter((post) => post.bookmarkedByMe);
  } else if (tab === "following") {
    visible = all.filter((post) => post.following);
  } else if (tab === "myPosts") {
    visible = all.filter((post) => (post.sharedBy || post.author).id === user.id);
  } else if (tab === "myNetwork") {
    visible = visible.filter((post) =>
      contacts.data?.some((person) => person.id === (post.sharedBy || post.author).id),
    );
  } else if (tab === "popular") {
    visible = originals.sort((a, b) => b.likesCount - a.likesCount);
  }

  let empty = t.noPosts;
  if (postId) empty = t.missingPost;
  else if (tab === "bookmarks") empty = t.noBookmarks;
  else if (tab === "following") empty = t.noFollowing;
  const network = !postId && tab === "myNetwork";
  const loading = posts.isPending || (network && contacts.isPending);
  const error = posts.error || (network && contacts.error);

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
            <PostForm
              user={user}
              onDone={() => {
                setTab("allPosts");
                setLimit(5);
              }}
            />
            <div className="feed-tabs" role="group" aria-label={t.feed}>
              {tabs.map((key) => (
                <button
                  key={key}
                  aria-pressed={tab === key}
                  onClick={() => {
                    setTab(key);
                    setLimit(5);
                  }}
                >
                  {key === "bookmarks" && <Bookmark size={15} className="mr-1 inline" />}
                  {t[key]}
                </button>
              ))}
            </div>
          </>
        )}
        {loading && <Loading card />}
        {error && <Problem error={error} retry={posts.error ? posts.refetch : contacts.refetch} />}
        {!loading && !error && !visible.length && (
          <Card>
            <p>{empty}</p>
          </Card>
        )}
        {visible.slice(0, limit).map((post) => (
          <PostCard
            key={(postId || "feed") + "-" + post.id + "-" + (post.sharedBy?.id || 0)}
            post={post}
            myId={user.id}
            openComments={!!postId}
          />
        ))}
        {visible.length > limit && (
          <Button variant="outline" onClick={() => setLimit(limit + 5)}>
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
            <button
              onClick={() => {
                setTab("myPosts");
                setLimit(5);
              }}
            >
              <b>
                {posts.data
                  ? all.filter((post) => (post.sharedBy || post.author).id === user.id).length
                  : "—"}
              </b>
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
