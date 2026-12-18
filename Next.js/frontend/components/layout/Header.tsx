"use client";

import { useLanguage, LanguageSwitcher } from "@/i18n/Language";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  ChevronDown,
  House,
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
import { api } from "@/lib/api";
import type { Contact, Person } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { Avatar, Brand } from "@/components/Common";
import ThemeSwitch from "@/components/ThemeSwitch";
import { Sidebar } from "./Sidebar";

type HeaderProps = {
  user: Person;
  notifications?: React.ReactNode;
};

export function Header({ user, notifications }: HeaderProps) {
  const { t } = useLanguage();
  const { logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().get("q") || "";
  const requests = useQuery({
    queryKey: ["requests"],
    queryFn: () => api<Contact[]>("/connections/requests"),
    refetchInterval: 4000,
  });

  const profile = "/profile/" + user.id;
  const links = [
    { href: "/feed", name: t.feed, icon: House },
    { href: profile, name: t.myProfile, icon: UserRound },
    { href: "/network", name: t.network, icon: Users, count: requests.data?.length },
    { href: "/messages", name: t.messages, icon: MessageSquare },
    { href: "/jobs", name: t.jobs, icon: BriefcaseBusiness },
  ].map((item) => ({
    ...item,
    active: pathname === item.href || pathname.startsWith(item.href + "/"),
  }));

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand-group">
          <Sidebar user={user} links={links} />
          <Link href="/feed" className="home-link">
            <Brand />
          </Link>
        </div>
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
          {links.map(({ href, icon: Icon, name, active, count }) => (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}>
              <span>
                <Icon size={19} />
                {!!count && <b>{count}</b>}
              </span>
              {name}
            </Link>
          ))}
        </nav>
        <div className="account">
          <LanguageSwitcher />
          <ThemeSwitch />
          {notifications}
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
  );
}
