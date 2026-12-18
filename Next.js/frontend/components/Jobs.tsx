"use client";

import { useLanguage } from "@/i18n/Language";
import Link from "next/link";
import { Bookmark, ArrowRight, ArrowUpRight, Check, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import type { Job } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { api, useMe, useSave } from "@/lib/api";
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

// Нишони як ширкат дар ҳамаи ҷойҳои кориаш якхела аст.
export function CompanyLogo({ job }: { job: Job }) {
  const marks: Record<string, React.ReactNode> = {
    Сарв: <path fill="#00916f" d="M22 2 8 21h7L5 34h14v7h6v-7h14L29 21h7Z" />,
    Наво: (
      <g stroke="#ee5b34" strokeWidth="5.5" strokeLinecap="round">
        <path d="M6 18v8M14 11v22M22 6v32M30 13v18M38 19v6" />
      </g>
    ),
    Атлас: (
      <g fill="#2858ed">
        <path d="M1 37 18 6h9L10 37Z M16 37l11-20 12 20H29l-2-5-2 5Z" />
      </g>
    ),
    "Skill Studio": (
      <g fill="#19223a">
        <path d="M4 4h17v17H4zM23 23h17v17H23z" />
        <circle cx="31.5" cy="12.5" r="8.5" />
        <circle cx="12.5" cy="31.5" r="8.5" fill="#955af6" />
      </g>
    ),
  };
  return (
    <svg aria-hidden="true" className="company" viewBox="0 0 44 44">
      {marks[job.company] ?? (
        <text x="10" y="33" fontSize="30" fill="currentColor">
          {job.company[0]}
        </text>
      )}
    </svg>
  );
}

export function SaveJob({ job }: { job: Job }) {
  const { t, sample } = useLanguage();
  const save = useSave();
  const label = job.savedByMe ? t.unsaveJob : t.saveJob;
  return (
    <Button
      variant="ghost"
      size="icon"
      className="rounded-full text-muted-foreground aria-pressed:text-primary"
      title={label}
      aria-pressed={job.savedByMe}
      aria-label={label + " · " + sample(job.title)}
      disabled={save.isPending}
      onClick={() =>
        save.mutate({
          path: "/jobs/" + job.id + "/save",
          method: job.savedByMe ? "DELETE" : "PUT",
          success: job.savedByMe ? t.jobUnsaved : t.jobSaved,
        })
      }
    >
      <Bookmark className="size-5" fill={job.savedByMe ? "currentColor" : "none"} />
    </Button>
  );
}

export function JobLink({ job, compact = false }: { job: Job; compact?: boolean }) {
  const { t, formatDate, sample } = useLanguage();
  const title = sample(job.title);
  const company = sample(job.company);
  const location = sample(job.location);
  const status = job.appliedByMe ? (
    <span className="status">
      <Check size={15} /> {t.applied}
    </span>
  ) : (
    <Badge variant="secondary">{t[job.type]}</Badge>
  );

  if (compact)
    return (
      <Link href={"/jobs/" + job.id} className="row job-link">
        <CompanyLogo job={job} />
        <div>
          <b>{title}</b>
          <p>
            {company} · {location}
          </p>
          {job.appliedByMe && status}
        </div>
        <ArrowUpRight size={16} className="text-muted-foreground" />
      </Link>
    );

  return (
    <div className="job-opening relative">
      <Link className="group block h-full" href={"/jobs/" + job.id}>
        <Card className="h-full transition-colors group-hover:border-blue-300">
          <div className="flex items-center gap-3 pr-9">
            <CompanyLogo job={job} />
            <div className="flex-1">
              <h2 className="group-hover:text-primary">{title}</h2>
              <p className="mt-0.5">{company}</p>
            </div>
          </div>
          <p className="my-5 flex-1 text-slate-600">{sample(job.description)}</p>
          <div className="flex flex-wrap items-center gap-3 border-t pt-4 text-[13px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} />
              {location}
            </span>
            {status}
            <time className="ms-auto" dateTime={job.createdAt}>
              {formatDate(job.createdAt)}
            </time>
          </div>
        </Card>
      </Link>
      <div className="absolute right-4 top-4">
        <SaveJob job={job} />
      </div>
    </div>
  );
}

export function RecommendedJobs() {
  const { t } = useLanguage();
  const jobs = useJobs();
  return (
    <Card className="vacancies">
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
    </Card>
  );
}
