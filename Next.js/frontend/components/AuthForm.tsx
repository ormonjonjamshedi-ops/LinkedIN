"use client";

import { useLanguage, LanguageSwitcher } from "@/i18n/Language";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth, type LoginResult } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import ThemeSwitch from "./ThemeSwitch";
import { Brand, Loading, Problem } from "./Common";

export default function AuthForm({ signup = false }: { signup?: boolean }) {
  const { t, errorText } = useLanguage();
  const router = useRouter();
  const auth = useAuth();
  const toast = useToast();
  const [visible, setVisible] = useState(false);
  const login = useMutation({
    mutationFn: (values: object) =>
      api<LoginResult>(signup ? "/auth/register" : "/auth/login", "POST", values),
    onError: toast.onError,
    onSuccess: auth.login,
  });

  useEffect(() => {
    if (auth.user) router.replace("/feed");
  }, [auth.user, router]);

  if (auth.error) return <Problem error={auth.error} retry={auth.retry} />;
  if (auth.loading || auth.user) return <Loading />;

  // Ҳангоми сабти ном сервер номи майдони хатодорро низ бармегардонад.
  const field = login.error instanceof ApiError ? login.error.field : undefined;
  function fieldError(name: string) {
    if (!login.error || name !== field) return null;
    return (
      <span role="alert" className="text-sm text-destructive">
        {errorText(login.error)}
      </span>
    );
  }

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
          <div className="auth-theme">
            <ThemeSwitch />
            <LanguageSwitcher />
          </div>
        </div>
        <form
          className="form auth-form"
          onInput={() => {
            if (login.error) login.reset();
          }}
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
                  {fieldError("firstName")}
                </label>
                <label>
                  {t.lastName}
                  <Input name="lastName" autoComplete="family-name" required />
                  {fieldError("lastName")}
                </label>
              </div>
              <label>
                {t.headline}
                <Input name="headline" placeholder={t.headlineExample} required />
                {fieldError("headline")}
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
            {fieldError("email")}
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
            {fieldError("password")}
          </label>
          {login.error && !field && <Problem error={login.error} />}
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
