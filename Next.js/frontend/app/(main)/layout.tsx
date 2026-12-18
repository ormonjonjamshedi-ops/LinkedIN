"use client";

import { useLanguage, LanguageSwitcher } from "@/i18n/Language";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, BriefcaseBusiness, LogOut, MessageCircle, Search, UserRound, Users } from "lucide-react";
import { api, tokenKey, useMe } from "@/lib/api";
import type { Contact } from "@/lib/types";
import { Avatar, Brand, Loading, Problem } from "@/components/Common";
import "./dashboard.css";

function Dashboard({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().get("q") || "";
  const client = useQueryClient();
  const requests = useQuery({
    queryKey: ["requests"],
    queryFn: () => api<Contact[]>("/connections/requests"),
    enabled: !!me.data,
    refetchInterval: 4000,
  });

  useEffect(() => {
    if (me.isSuccess && !me.data) router.replace("/login");
  }, [me.data, me.isSuccess, router]);

  if (me.error) return <Problem error={me.error} retry={me.refetch} />;
  const user = me.data;
  const profile = user ? "/profile/" + user.id : "/";
  const links = [
    { href: profile, name: t.myProfile, icon: UserRound },
    { href: "/network", name: t.network, icon: Users },
    { href: "/messages", name: t.messages, icon: MessageCircle },
    { href: "/jobs", name: t.jobs, icon: BriefcaseBusiness },
  ];

  function logout() {
    localStorage.removeItem(tokenKey);
    client.clear();
    router.replace("/login");
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href={profile}>
          <Brand />
        </Link>
        {user && (
          <Link className="mini" href={profile}>
            <Avatar user={user} size={72} />
            <b>
              {user.firstName} {user.lastName}
            </b>
            <span>{user.headline}</span>
          </Link>
        )}
        <LanguageSwitcher />
        <nav aria-label={t.menu}>
          {links.map(({ href, icon: Icon, name }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}
            >
              <Icon size={20} /> {name}
              {href === "/network" && !!requests.data?.length && <b>{requests.data.length}</b>}
            </Link>
          ))}
        </nav>
        <button className="logout" onClick={logout} aria-label={t.logout}>
          <LogOut size={19} />
          <span>{t.logout}</span>
        </button>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <form
            className="field"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              const q = String(new FormData(event.currentTarget).get("q")).trim();
              router.push("/search?" + new URLSearchParams({ q }));
            }}
          >
            <Search />
            <input
              key={search}
              defaultValue={search}
              name="q"
              type="search"
              placeholder={t.searchPlaceholder}
              aria-label={t.searchTitle}
            />
            <button aria-label={t.search}>
              <ArrowRight />
            </button>
          </form>
          <LanguageSwitcher />
          {user && (
            <Link className="account" href={profile} aria-label={t.openProfile}>
              <Avatar user={user} size={37} />
              <b>{user.firstName}</b>
            </Link>
          )}
        </header>
        <Suspense fallback={<Loading />}>{children}</Suspense>
      </div>
    </div>
  );
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <Dashboard>{children}</Dashboard>
    </Suspense>
  );
}
