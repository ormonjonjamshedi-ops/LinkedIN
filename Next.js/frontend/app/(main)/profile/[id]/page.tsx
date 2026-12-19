"use client";

import { useLanguage } from "@/i18n/Language";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  GraduationCap,
  MapPin,
  Users,
  Rss,
  Check,
  Plus,
  ThumbsUp,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api, useImageSrc, useMe, useSave } from "@/lib/api";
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
  const { t, formatDate, sample } = useLanguage();
  const me = useMe();
  const follow = useSave();
  const endorse = useSave();
  const { id } = useParams<{ id: string }>();
  const profile = useQuery({
    queryKey: ["profile", id],
    queryFn: () => api<Profile>("/users/" + id),
    enabled: !!me.data,
    staleTime: 0,
    refetchInterval: 4000,
  });

  const cover = useImageSrc(profile.data?.coverUrl);
  if (profile.isPending) return <Loading card />;
  if (profile.error) return <Problem error={profile.error} retry={profile.refetch} />;
  const person = profile.data;
  const mine = person.id === me.data?.id;
  const demoText = (value: string) => (person.id <= 5 ? sample(value) : value);

  return (
    <main className="columns profile-page">
      <div className="stack">
        <Card className="profile">
          <div
            className="cover"
            style={
              cover
                ? {
                    backgroundImage:
                      "url(" + JSON.stringify(cover) + "), url(/ascent.webp)",
                    backgroundPosition: "center, center 53%",
                  }
                : undefined
            }
          />
          <div className={mine ? "bio" : "bio visiting"}>
            <div className="profile-actions">
              <div className="profile-photo">
                <Avatar user={person} size={112} />
              </div>
              {mine ? <ProfileForm profile={person} /> : <ConnectionActions profile={person} />}
            </div>
            <h1>
              {person.firstName} {person.lastName}
            </h1>
            <p className="headline">{person.headline}</p>
            <div className="details">
              {!mine && (
                <Button
                  size="sm"
                  variant={person.followedByMe ? "secondary" : "outline"}
                  aria-pressed={person.followedByMe}
                  disabled={follow.isPending}
                  onClick={() =>
                    follow.mutate({
                      path: "/users/" + person.id + "/follow",
                      method: person.followedByMe ? "DELETE" : "PUT",
                      success: person.followedByMe ? t.unfollowed : t.followed,
                    })
                  }
                >
                  {person.followedByMe ? <Check /> : <Plus />}
                  {person.followedByMe ? t.unfollow : t.follow}
                </Button>
              )}
              <span>
                <Rss size={15} /> {t.followers} · {person.followersCount}
              </span>
              {person.location && (
                <span>
                  <MapPin size={16} /> {demoText(person.location)}
                </span>
              )}
              {mine ? (
                <Link href="/network" aria-live="polite">
                  <Users size={16} /> {t.connections} · {person.connectionsCount}
                </Link>
              ) : (
                <span>
                  <Users size={16} /> {t.connections} · {person.connectionsCount}
                </span>
              )}
            </div>
          </div>
        </Card>
        <Card>
          <section className="profile-about">
            <h2>{t.about}</h2>
            <p className={person.about ? "about" : ""}>{demoText(person.about) || t.emptyAbout}</p>
          </section>
          <div className="section-head">
            <h2>{t.skills}</h2>
            {mine && <SkillForm />}
          </div>
          <div className="actions">
            {person.skills.length === 0 && <p>{t.emptySkills}</p>}
            {person.endorsements.map(({ skill, count, endorsedByMe }) => (
              <Badge variant="secondary" className="skill" key={skill}>
                <span>{skill}</span>
                {mine && count > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp size={13} /> {count}
                  </span>
                )}
                {!mine && (
                  <Button
                    size="xs"
                    variant={endorsedByMe ? "default" : "ghost"}
                    className="rounded-full"
                    aria-pressed={endorsedByMe}
                    title={endorsedByMe ? t.unendorse : t.endorse}
                    aria-label={(endorsedByMe ? t.unendorse : t.endorse) + " · " + skill + " · " + count}
                    disabled={endorse.isPending}
                    onClick={() =>
                      endorse.mutate({
                        path: "/users/" + person.id + "/endorse",
                        method: endorsedByMe ? "DELETE" : "PUT",
                        body: { skill },
                        success: endorsedByMe ? t.unendorsed : t.endorsed,
                      })
                    }
                  >
                    <ThumbsUp fill={endorsedByMe ? "currentColor" : "none"} /> {count}
                  </Button>
                )}
                {mine && <RemoveEntry name={skill} path="/users/me/skills" />}
              </Badge>
            ))}
          </div>
        </Card>
        <Card>
          <div className="section-head">
            <h2>{t.experience}</h2>
            {mine && <ExperienceForm />}
          </div>
          {person.experience.length === 0 && <p>{t.emptyWork}</p>}
          {person.experience.map((job) => (
            <article className="entry" key={job.id}>
              <span className="entry-symbol">
                <BriefcaseBusiness size={22} />
              </span>
              <div>
                <h3>{demoText(job.position)}</h3>
                <b>{job.company}</b>
                <p>
                  {formatDate(job.startDate, true)} —{" "}
                  {job.endDate ? formatDate(job.endDate, true) : t.now}
                </p>
                <p className="about">{demoText(job.description)}</p>
              </div>
              {mine && (
                <div className="actions">
                  <ExperienceForm job={job} />
                  <RemoveEntry name={demoText(job.position)} path={"/users/me/experience/" + job.id} />
                </div>
              )}
            </article>
          ))}
          <div className="career-divider" />
          <div className="section-head">
            <h2>{t.education}</h2>
            {mine && <EducationForm />}
          </div>
          {person.education.length === 0 && <p>{t.emptyEducation}</p>}
          {person.education.map((item) => (
            <article className="entry" key={item.id}>
              <span className="entry-symbol">
                <GraduationCap size={22} />
              </span>
              <div>
                <h3>{demoText(item.school)}</h3>
                <b>{demoText(item.specialty)}</b>
                <p>
                  {item.startYear} — {item.endYear}
                </p>
              </div>
              {mine && (
                <div className="actions">
                  <EducationForm item={item} />
                  <RemoveEntry name={demoText(item.school)} path={"/users/me/education/" + item.id} />
                </div>
              )}
            </article>
          ))}
        </Card>
      </div>
      <aside className="stack">
        <Suggestions compact />
        <RecommendedJobs />
      </aside>
    </main>
  );
}
