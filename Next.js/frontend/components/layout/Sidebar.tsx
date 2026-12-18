"use client";

import Link from "next/link";
import { LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/i18n/Language";
import { useAuth } from "@/context/AuthContext";
import type { Person } from "@/lib/types";
import { Avatar, Brand } from "@/components/Common";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type MenuItem = {
  href: string;
  name: string;
  icon: LucideIcon;
  active: boolean;
  count?: number;
};

// Барои ҳар ду меню аз як рӯйхати пайвандҳо истифода мебарем.
export function Sidebar({ user, links }: { user: Person; links: MenuItem[] }) {
  const { t } = useLanguage();
  const { logout } = useAuth();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t.menu} title={t.menu}>
          <Menu className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sidebar" showCloseButton={false} aria-describedby={undefined}>
        <div className="flex items-center justify-between">
          <DialogTitle className="sr-only">{t.menu}</DialogTitle>
          <Brand />
          <DialogClose asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t.close}>
              <X />
            </Button>
          </DialogClose>
        </div>
        <div className="flex items-center gap-3 border-y py-5">
          <Avatar user={user} size={46} />
          <div className="min-w-0">
            <b>
              {user.firstName} {user.lastName}
            </b>
            <p className="text-[13px]">{user.headline}</p>
          </div>
        </div>
        <nav aria-label={t.menu} className="grid gap-1.5">
          {links.map(({ href, name, icon: Icon, active, count }) => (
            <DialogClose key={href} asChild>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="flex items-center gap-3 rounded-lg p-3 font-medium hover:bg-muted aria-[current=page]:bg-accent aria-[current=page]:text-primary"
              >
                <Icon size={19} />
                {name}
                {!!count && (
                  <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs text-white">
                    {count}
                  </span>
                )}
              </Link>
            </DialogClose>
          ))}
        </nav>
        <Button
          variant="ghost"
          className="mt-auto justify-start gap-3 text-muted-foreground"
          onClick={logout}
        >
          <LogOut />
          {t.logout}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
