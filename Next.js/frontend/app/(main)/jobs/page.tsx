"use client";

import { useLanguage } from "@/i18n/Language";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BriefcaseBusiness } from "lucide-react";
import { useState } from "react";
import { JobLink, formats, useJobs } from "@/components/Jobs";
import { Loading, Problem } from "@/components/Common";

export default function JobsPage() {
  const { t } = useLanguage();
  const jobs = useJobs();
  const [format, setFormat] = useState("");
  const [mine, setMine] = useState(false);

  if (jobs.isPending) return <Loading />;
  if (jobs.error) return <Problem error={jobs.error} retry={jobs.refetch} />;

  const visible = jobs.data.filter(
    (job) => (!format || format === job.type) && (!mine || job.appliedByMe),
  );
  return (
    <main>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1>
          {t.jobs} <span className="count">{visible.length}</span>
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={format || "all"}
            onValueChange={(value) => setFormat(value === "all" ? "" : value)}
          >
            <SelectTrigger className="bg-white" aria-label={t.format}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">{t.allFormats}</SelectItem>
              {formats.map((key) => (
                <SelectItem key={key} value={key}>
                  {t[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant={mine ? "default" : "outline"}
            aria-pressed={mine}
            onClick={() => setMine(!mine)}
          >
            <BriefcaseBusiness /> {t.myApplications}
          </Button>
        </div>
      </div>
      {visible.length === 0 && <p className="empty">{mine ? t.noApplications : t.noJobs}</p>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:gap-5">
        {visible.map((job) => (
          <JobLink key={job.id} job={job} />
        ))}
      </div>
    </main>
  );
}
