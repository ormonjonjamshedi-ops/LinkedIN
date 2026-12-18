"use client";

import { useState } from "react";
import { JobLink, formats, useJobs } from "@/components/Jobs";
import { Loading, Problem } from "@/components/Common";

export default function JobsPage() {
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
          Вакансии <span className="count">{visible.length}</span>
        </h1>
      </div>
      <section className="card">
        <div className="filters">
          <select
            value={format}
            onChange={(event) => setFormat(event.target.value)}
            aria-label="Формат работы"
          >
            <option value="">Все форматы</option>
            {Object.entries(formats).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
          <button className="btn" aria-pressed={mine} onClick={() => setMine(!mine)}>
            Мои отклики
          </button>
        </div>
        {visible.length === 0 && (
          <p className="empty">{mine ? "Откликов по этим условиям нет." : "Подходящих вакансий нет."}</p>
        )}
        {visible.map((job) => (
          <JobLink key={job.id} job={job} />
        ))}
      </section>
    </main>
  );
}
