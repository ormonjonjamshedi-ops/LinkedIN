"use client";

import { useLanguage, LanguageSwitcher } from "@/i18n/Language";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { api, tokenKey } from "@/lib/api";
import type { Person } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Brand, Problem } from "./Common";
import ThemeSwitch from "./ThemeSwitch";

type Session = { token: string; user: Person };

export default function AuthForm({ signup = false }: { signup?: boolean }) {
  const { t } = useLanguage();
  const router = useRouter();
  const client = useQueryClient();
  const [visible, setVisible] = useState(false);
  const login = useMutation({
    mutationFn: (values: object) =>
      api<Session>(signup ? "/auth/register" : "/auth/login", "POST", values),
    onSuccess: ({ token, user }) => {
      localStorage.setItem(tokenKey, token);
      client.clear();
      client.setQueryData(["me"], user);
      router.replace("/feed");
    },
  });

  return (
    <main className="auth">
      <section className="auth-art">
        <Brand />
        <div className="auth-copy">
          <h1>
            {t.career}
            <br />
            <em>{t.connect}</em>
          </h1>
        </div>
      </section>
      <section className="auth-content">
        <div className="auth-top">
          <Brand />
          <div className="auth-theme"><ThemeSwitch /><LanguageSwitcher /></div>
        </div>
        <form
          className="form auth-form"
          onSubmit={(event) => {
            event.preventDefault();
            login.mutate(Object.fromEntries(new FormData(event.currentTarget)));
          }}
        >
          <header>
            <h2>{signup ? t.signupTitle : t.loginTitle}</h2>
            <p>{signup ? t.signupHint : t.loginHint}</p>
          </header>
          {signup && (
            <>
              <div className="pair">
                <label>
                  {t.firstName}
                  <Input name="firstName" autoComplete="given-name" required />
                </label>
                <label>
                  {t.lastName}
                  <Input name="lastName" autoComplete="family-name" required />
                </label>
              </div>
              <label>
                {t.headline}
                <Input name="headline" placeholder={t.headlineExample} required />
              </label>
            </>
          )}
          <label>
            {t.email}
            <span className="field">
              <Mail />
              <Input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                required
              />
            </span>
          </label>
          <label>
            {t.password}
            <span className="field">
              <LockKeyhole />
              <Input
                name="password"
                type={visible ? "text" : "password"}
                placeholder={signup ? t.passwordHint : t.enterPassword}
                required
                minLength={6}
                autoComplete={signup ? "new-password" : "current-password"}
              />
              <button
                type="button"
                aria-label={visible ? t.hidePassword : t.showPassword}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </span>
          </label>
          {login.error && <Problem error={login.error} />}
          <Button className="h-12 w-full text-[15px] font-semibold" disabled={login.isPending}>
            {login.isPending ? t.wait : signup ? t.register : t.login}{" "}
            <ArrowRight className="size-[18px]" />
          </Button>
          <p>
            {signup ? t.hasProfile : t.noProfile}{" "}
            <Link href={signup ? "/login" : "/register"}>{signup ? t.login : t.createAccount}</Link>
          </p>
        </form>
      </section>
    </main>
  );
}
