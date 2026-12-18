"use client";

import { useLanguage } from "@/i18n/Language";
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
    <main className="job-page">
      <div className="section-head">
        <h1>
          {t.jobs} <span className="count">{visible.length}</span>
        </h1>
      </div>
      <section className="card">
        <div className="filters">
          <select
            value={format}
            onChange={(event) => setFormat(event.target.value)}
            aria-label={t.format}
          >
            <option value="">{t.allFormats}</option>
            {formats.map((key) => (
              <option key={key} value={key}>
                {t[key]}
              </option>
            ))}
          </select>
          <button className="btn" aria-pressed={mine} onClick={() => setMine(!mine)}>
            {t.myApplications}
          </button>
        </div>
        {visible.length === 0 && <p className="empty">{mine ? t.noApplications : t.noJobs}</p>}
        {visible.map((job) => (
          <JobLink key={job.id} job={job} />
        ))}
      </section>
    </main>
  );
}
