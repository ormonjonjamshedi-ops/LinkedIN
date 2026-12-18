"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { BriefcaseBusiness, GraduationCap, MapPin, Users } from "lucide-react";
import { api, useMe } from "@/lib/api";
import type { Profile } from "@/lib/types";
import { Avatar, Loading, Problem } from "@/components/Common";
import { ConnectionActions, Suggestions } from "@/components/People";
import {
  ProfileForm,
  ExperienceForm,
  EducationForm,
  SkillForm,
  RemoveEntry,
} from "@/components/ProfileForms";
import { RecommendedJobs } from "@/components/Jobs";

export default function ProfilePage() {
  const me = useMe();
  const { id } = useParams<{ id: string }>();
  const profile = useQuery({
    queryKey: ["profile", id],
    queryFn: () => api<Profile>("/users/" + id),
    enabled: !!me.data,
  });

  if (profile.isPending) return <Loading />;
  if (profile.error) return <Problem error={profile.error} retry={profile.refetch} />;
  const person = profile.data;
  const mine = person.id === me.data?.id;

  return (
    <main className="columns">
      <div className="stack">
        <section className="card profile">
          <div
            className="cover"
            style={
              person.coverUrl
                ? { backgroundImage: "url(" + JSON.stringify(person.coverUrl) + ")" }
                : undefined
            }
          />
          <div className="bio">
            <div className="profile-actions">
              <Avatar user={person} size={102} />
              {mine ? <ProfileForm profile={person} /> : <ConnectionActions profile={person} />}
            </div>
            <h1>
              {person.firstName} {person.lastName}
            </h1>
            <p className="headline">{person.headline}</p>
            <div className="details">
              {person.location && (
                <span>
                  <MapPin size={16} /> {person.location}
                </span>
              )}
              {mine ? (
                <Link href="/network">
                  <Users size={16} /> Контакты · {person.connectionsCount}
                </Link>
              ) : (
                <span>
                  <Users size={16} /> Контакты · {person.connectionsCount}
                </span>
              )}
            </div>
            <p className="about">{person.about || "Описание пока не добавлено."}</p>
          </div>
        </section>
        <section className="card">
          <div className="section-head">
            <h2>Навыки</h2>
            {mine && <SkillForm />}
          </div>
          <div className="actions">
            {person.skills.length === 0 && <p>Навыки не указаны.</p>}
            {person.skills.map((skill) => (
              <span className="skill" key={skill}>
                {skill}
                {mine && <RemoveEntry name={skill} path="/users/me/skills" />}
              </span>
            ))}
          </div>
        </section>
        <section className="card">
          <div className="section-head">
            <h2>Опыт работы</h2>
            {mine && <ExperienceForm />}
          </div>
          {person.experience.length === 0 && <p>Опыт работы не указан.</p>}
          {person.experience.map((job) => (
            <article className="entry" key={job.id}>
              <span className="square">
                <BriefcaseBusiness size={21} />
              </span>
              <div>
                <h3>{job.position}</h3>
                <b>{job.company}</b>
                <p>
                  {job.startDate} — {job.endDate || "сейчас"}
                </p>
                <p className="about">{job.description}</p>
              </div>
              {mine && (
                <div className="actions">
                  <ExperienceForm job={job} />
                  <RemoveEntry name={job.position} path={"/users/me/experience/" + job.id} />
                </div>
              )}
            </article>
          ))}
        </section>
        <section className="card">
          <div className="section-head">
            <h2>Образование</h2>
            {mine && <EducationForm />}
          </div>
          {person.education.length === 0 && <p>Образование не указано.</p>}
          {person.education.map((item) => (
            <article className="entry" key={item.id}>
              <span className="square">
                <GraduationCap size={22} />
              </span>
              <div>
                <h3>{item.school}</h3>
                <b>{item.specialty}</b>
                <p>
                  {item.startYear} — {item.endYear}
                </p>
              </div>
              {mine && <RemoveEntry name={item.school} path={"/users/me/education/" + item.id} />}
            </article>
          ))}
        </section>
      </div>
      <aside className="stack">
        <Suggestions compact />
        <RecommendedJobs />
      </aside>
    </main>
  );
}
