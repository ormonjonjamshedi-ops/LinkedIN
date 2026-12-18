"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Job } from "@/lib/types";
import { api, useMe } from "@/lib/api";
import { Loading, Problem } from "./Common";

export const formats = { remote: "Удалённо", hybrid: "Гибрид", office: "В офисе" };

export function useJobs() {
  const me = useMe();
  return useQuery({
    queryKey: ["jobs"],
    queryFn: () => api<Job[]>("/jobs"),
    enabled: !!me.data,
  });
}

export function CompanyLogo({ job }: { job: Job }) {
  return (
    <span className={"square company tone" + (job.id % 4)} aria-hidden="true">
      {job.company[0]}
    </span>
  );
}

export function JobLink({ job, compact = false }: { job: Job; compact?: boolean }) {
  return (
    <Link className="row job-link" href={"/jobs/" + job.id}>
      <CompanyLogo job={job} />
      <div>
        <b>{job.title}</b>
        <p>
          {job.company} · {job.location}
        </p>
        {!compact && <p>{new Date(job.createdAt).toLocaleDateString("ru-RU")}</p>}
      </div>
      {job.appliedByMe ? (
        <span className="status">
          <Check size={15} /> Вы откликнулись
        </span>
      ) : (
        <span className="tag">{formats[job.type]}</span>
      )}
    </Link>
  );
}

export function RecommendedJobs() {
  const jobs = useJobs();
  return (
    <section className="card vacancies">
      <div className="section-head">
        <h2>Новые вакансии</h2>
      </div>
      {jobs.isPending && <Loading />}
      {jobs.error && <Problem error={jobs.error} retry={jobs.refetch} />}
      {jobs.data?.length === 0 && <p>Открытых вакансий нет.</p>}
      {jobs.data?.slice(0, 3).map((job) => (
        <JobLink job={job} compact key={job.id} />
      ))}
      <Link className="text-btn" href="/jobs">
        Все вакансии <ArrowRight size={16} />
      </Link>
    </section>
  );
}
