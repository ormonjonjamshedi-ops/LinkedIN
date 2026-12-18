"use client";

import { useLanguage, LanguageSwitcher } from "@/i18n/Language";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { api, tokenKey } from "@/lib/api";
import type { Person } from "@/lib/types";
import { Brand, Problem } from "./Common";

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
      router.replace("/profile/" + user.id);
    },
  });

  return (
    <main className="auth">
      <section className="auth-art">
        <Brand />
        <div>
          <h1>
            {t.career}
            <br />
            <em>{t.connect}</em>
          </h1>
          <p>{t.intro}</p>
        </div>
      </section>
      <section className="auth-content">
        <LanguageSwitcher />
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
                  <input name="firstName" autoComplete="given-name" required />
                </label>
                <label>
                  {t.lastName}
                  <input name="lastName" autoComplete="family-name" required />
                </label>
              </div>
              <label>
                {t.headline}
                <input name="headline" placeholder={t.headlineExample} required />
              </label>
            </>
          )}
          <label>
            {t.email}
            <span className="field">
              <Mail />
              <input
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
              <input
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
          <button className="btn primary" disabled={login.isPending}>
            {login.isPending ? t.wait : signup ? t.register : t.login} <ArrowRight size={18} />
          </button>
          <p>
            {signup ? t.hasProfile : t.noProfile}{" "}
            <Link href={signup ? "/login" : "/register"}>{signup ? t.login : t.createAccount}</Link>
          </p>
        </form>
      </section>
    </main>
  );
}
