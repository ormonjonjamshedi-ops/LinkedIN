"use client";

import { useLanguage, LanguageSwitcher } from "@/i18n/Language";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  House,
  ChevronDown,
  LogOut,
  MessageSquare,
  Search,
  UserRound,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { api, tokenKey, useMe } from "@/lib/api";
import type { Contact } from "@/lib/types";
import { Avatar, Brand, Loading, Problem } from "@/components/Common";
import ThemeSwitch from "@/components/ThemeSwitch";
import NotificationBell from "@/components/NotificationBell";
import "./dashboard.css";
import "./navigation.css";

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
    { href: "/feed", name: t.feed, icon: House },
    { href: profile, name: t.myProfile, icon: UserRound },
    { href: "/network", name: t.network, icon: Users },
    { href: "/messages", name: t.messages, icon: MessageSquare },
    { href: "/jobs", name: t.jobs, icon: BriefcaseBusiness },
  ];

  function logout() {
    localStorage.removeItem(tokenKey);
    client.clear();
    router.replace("/login");
  }

  if (!user) return <Loading />;

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/feed" className="home-link">
            <Brand />
          </Link>
          <form
            className="search-field"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              const q = String(new FormData(event.currentTarget).get("q")).trim();
              router.push("/search?" + new URLSearchParams({ q }));
            }}
          >
            <button type="submit" aria-label={t.search}>
              <Search size={18} />
            </button>
            <Input
              key={search}
              defaultValue={search}
              name="q"
              type="search"
              placeholder={t.searchPlaceholder}
              aria-label={t.searchTitle}
            />
            <span aria-hidden="true">{t.searchTitle}</span>
          </form>
          <nav aria-label={t.menu}>
            {links.map(({ href, icon: Icon, name }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}
              >
                <span>
                  <Icon size={19} />
                  {href === "/network" && !!requests.data?.length && <b>{requests.data.length}</b>}
                </span>
                {name}
              </Link>
            ))}
          </nav>
          <div className="account">
            <LanguageSwitcher />
            <ThemeSwitch />
            <NotificationBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  aria-label={t.openProfile}
                  variant="ghost"
                  className="gap-1.5 rounded-full !p-0 hover:bg-transparent"
                >
                  <Avatar user={user} size={36} />
                  <ChevronDown className="hidden text-muted-foreground sm:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={12} className="w-60 rounded-xl p-1.5">
                <DropdownMenuLabel className="break-words px-3 py-2">
                  <b>
                    {user.firstName} {user.lastName}
                  </b>
                  <div className="text-xs font-normal text-muted-foreground">{user.headline}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={profile}>
                    <UserRound />
                    {t.myProfile}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={logout}>
                  <LogOut />
                  {t.logout}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
      <div className="workspace">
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
