"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, BriefcaseBusiness, LogOut, Search, UserRound, Users } from "lucide-react";
import { api, tokenKey, useMe } from "@/lib/api";
import type { Contact } from "@/lib/types";
import { Avatar, Brand, Loading, Problem } from "@/components/Common";
import "./dashboard.css";

function Dashboard({ children }: { children: React.ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().get("q") || "";
  const client = useQueryClient();
  const requests = useQuery({
    queryKey: ["requests"],
    queryFn: () => api<Contact[]>("/connections/requests"),
    enabled: !!me.data,
  });

  useEffect(() => {
    if (me.isSuccess && !me.data) router.replace("/login");
  }, [me.data, me.isSuccess, router]);

  if (me.error) return <Problem error={me.error} retry={me.refetch} />;
  const user = me.data;
  const profile = user ? "/profile/" + user.id : "/";
  const links = [
    { href: profile, name: "Мой профиль", icon: UserRound },
    { href: "/network", name: "Моя сеть", icon: Users },
    { href: "/jobs", name: "Вакансии", icon: BriefcaseBusiness },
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
        <nav aria-label="Основное меню">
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
        <button className="logout" onClick={logout} aria-label="Выйти">
          <LogOut size={19} />
          <span>Выйти</span>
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
              placeholder="Поиск по имени или профессии"
              aria-label="Поиск людей"
            />
            <button aria-label="Найти">
              <ArrowRight />
            </button>
          </form>
          {user && (
            <Link className="account" href={profile} aria-label="Открыть свой профиль">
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
