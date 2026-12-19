"use client";

import { useLanguage } from "@/i18n/Language";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { api, useMe, useSave } from "@/lib/api";
import type { Job } from "@/lib/types";
import { Loading, Problem } from "@/components/Common";
import { CompanyLogo, SaveJob } from "@/components/Jobs";

export default function JobPage() {
  const { t, formatDate, sample } = useLanguage();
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
    <main className="columns job-detail">
      <div className="stack">
        <Link href="/jobs" className="text-btn">
          <ArrowLeft size={16} /> {t.backToJobs}
        </Link>
        <Card className="vacancy">
          <div className="flex items-center justify-between gap-2">
            <div className="person">
              <CompanyLogo job={job} />
              <b>
                {sample(job.company)} · {sample(job.location)}
              </b>
            </div>
            <SaveJob job={job} />
          </div>
          <h1>{sample(job.title)}</h1>
          <p>
            {t[job.type]} · {formatDate(job.createdAt)}
          </p>
          <h2>{t.description}</h2>
          <p>{sample(job.description)}</p>
          <h2>{t.requirements}</h2>
          <ul>
            {job.requirements.map((item) => (
              <li key={item}>{sample(item)}</li>
            ))}
          </ul>
        </Card>
      </div>
      <Card className="application">
        {job.appliedByMe ? (
          <div className="status">
            <CheckCircle2 size={20} /> {t.applied}
          </div>
        ) : (
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              const body = Object.fromEntries(new FormData(event.currentTarget));
              save.mutate({
                path: "/jobs/" + job.id + "/apply",
                method: "POST",
                success: t.applicationSent,
                body,
              });
            }}
          >
            <h2>{t.apply}</h2>
            <label>
              {t.letter}
              <Textarea name="coverLetter" placeholder={t.letterHint} rows={5} required />
            </label>
            <label>
              {t.resume}
              <Input name="cvUrl" type="url" required placeholder="https://…" />
            </label>
            {save.error && <Problem error={save.error} />}
            <Button size="lg" disabled={save.isPending}>
              <Send size={17} /> {t.sendApplication}
            </Button>
          </form>
        )}
      </Card>
    </main>
  );
}
