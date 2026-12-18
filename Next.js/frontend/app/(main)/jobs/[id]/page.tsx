"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Send } from "lucide-react";
import { api, useMe, useSave } from "@/lib/api";
import type { Job } from "@/lib/types";
import { Loading, Problem } from "@/components/Common";
import { CompanyLogo, formats } from "@/components/Jobs";

export default function JobPage() {
  const { id } = useParams<{ id: string }>();
  const me = useMe();
  const result = useQuery({
    queryKey: ["jobs", id],
    queryFn: () => api<Job>("/jobs/" + id),
    enabled: !!me.data,
  });
  const save = useSave();
  if (result.isPending) return <Loading />;
  if (result.error) return <Problem error={result.error} retry={result.refetch} />;

  const job = result.data;
  return (
    <main className="columns">
      <div className="stack">
        <Link href="/jobs" className="text-btn">
          <ArrowLeft size={16} /> К вакансиям
        </Link>
        <article className="card vacancy">
          <div className="person">
            <CompanyLogo job={job} />
            <b>
              {job.company} · {job.location}
            </b>
          </div>
          <h1>{job.title}</h1>
          <p>
            {formats[job.type]} · {new Date(job.createdAt).toLocaleDateString("ru-RU")}
          </p>
          <h2>Описание</h2>
          <p>{job.description}</p>
          <h2>Требования</h2>
          <ul>
            {job.requirements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
      </div>
      <section className="card">
        {job.appliedByMe ? (
          <div className="status">
            <CheckCircle2 size={20} /> Вы откликнулись
          </div>
        ) : (
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              const body = Object.fromEntries(new FormData(event.currentTarget));
              save.mutate({ path: "/jobs/" + job.id + "/apply", method: "POST", body });
            }}
          >
            <h2>Отклик на вакансию</h2>
            <label>
              Сопроводительное письмо
              <textarea name="coverLetter" placeholder="Расскажите о своём опыте" rows={5} required />
            </label>
            <label>
              Ссылка на резюме
              <input name="cvUrl" type="url" required placeholder="https://…" />
            </label>
            {save.error && <Problem error={save.error} />}
            <button className="btn primary" disabled={save.isPending}>
              <Send size={17} /> Отправить отклик
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
