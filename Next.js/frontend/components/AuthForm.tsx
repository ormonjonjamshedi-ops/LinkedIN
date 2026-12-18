"use client";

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
            Развивай карьеру.
            <br />
            <em>Расширяй связи.</em>
          </h1>
          <p>Знакомьтесь со специалистами и находите новые возможности для роста.</p>
        </div>
      </section>
      <section className="auth-content">
        <form
          className="form auth-form"
          onSubmit={(event) => {
            event.preventDefault();
            login.mutate(Object.fromEntries(new FormData(event.currentTarget)));
          }}
        >
          <header>
            <h2>{signup ? "Создать профиль" : "Вход в SkillLink"}</h2>
            <p>
              {signup
                ? "Добавьте основные данные для начала работы."
                : "Войдите, чтобы продолжить работу с профилем."}
            </p>
          </header>
          {signup && (
            <>
              <div className="pair">
                <label>
                  Имя
                  <input name="firstName" autoComplete="given-name" required />
                </label>
                <label>
                  Фамилия
                  <input name="lastName" autoComplete="family-name" required />
                </label>
              </div>
              <label>
                Специализация
                <input name="headline" placeholder="Frontend Developer" required />
              </label>
            </>
          )}
          <label>
            Электронная почта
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
            Пароль
            <span className="field">
              <LockKeyhole />
              <input
                name="password"
                type={visible ? "text" : "password"}
                placeholder={signup ? "Минимум 6 символов" : "Введите пароль"}
                required
                minLength={6}
                autoComplete={signup ? "new-password" : "current-password"}
              />
              <button
                type="button"
                aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </span>
          </label>
          {login.error && <Problem error={login.error} />}
          <button className="btn primary" disabled={login.isPending}>
            {login.isPending ? "Подождите…" : signup ? "Зарегистрироваться" : "Войти"}{" "}
            <ArrowRight size={18} />
          </button>
          <p>
            {signup ? "Уже есть профиль? " : "Нет профиля? "}
            <Link href={signup ? "/login" : "/register"}>{signup ? "Войти" : "Создать аккаунт"}</Link>
          </p>
        </form>
      </section>
    </main>
  );
}
