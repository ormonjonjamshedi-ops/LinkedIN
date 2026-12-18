"use client";

import { useLanguage } from "@/i18n/Language";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Job } from "@/lib/types";
import { api, useMe } from "@/lib/api";
import { Loading, Problem } from "./Common";

export const formats = ["remote", "hybrid", "office"] as const;

export function useJobs() {
  const me = useMe();
  return useQuery({
    queryKey: ["jobs"],
    queryFn: () => api<Job[]>("/jobs"),
    enabled: !!me.data,
  });
}

export function CompanyLogo({ job }: { job: Job }) {
  const { sample } = useLanguage();
  return (
    <span className={"square company tone" + (job.id % 4)} aria-hidden="true">
      {sample(job.company)[0]}
    </span>
  );
}

export function JobLink({ job, compact = false }: { job: Job; compact?: boolean }) {
  const { t, formatDate, sample } = useLanguage();
  return (
    <Link className="row job-link" href={"/jobs/" + job.id}>
      <CompanyLogo job={job} />
      <div>
        <b>{sample(job.title)}</b>
        <p>
          {sample(job.company)} · {sample(job.location)}
        </p>
        {!compact && <p>{formatDate(job.createdAt)}</p>}
      </div>
      {job.appliedByMe ? (
        <span className="status">
          <Check size={15} /> {t.applied}
        </span>
      ) : (
        <span className="tag">{t[job.type]}</span>
      )}
    </Link>
  );
}

export function RecommendedJobs() {
  const { t } = useLanguage();
  const jobs = useJobs();
  return (
    <section className="card vacancies">
      <div className="section-head">
        <h2>{t.newJobs}</h2>
      </div>
      {jobs.isPending && <Loading />}
      {jobs.error && <Problem error={jobs.error} retry={jobs.refetch} />}
      {jobs.data?.length === 0 && <p>{t.emptyJobs}</p>}
      {jobs.data?.slice(0, 3).map((job) => (
        <JobLink job={job} compact key={job.id} />
      ))}
      <Link className="text-btn" href="/jobs">
        {t.allJobs} <ArrowRight size={16} />
      </Link>
    </section>
  );
}
