"use client";

import { useLanguage } from "@/i18n/Language";
import { useRef } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useSave } from "@/lib/api";
import type { Experience, Profile } from "@/lib/types";
import { Problem } from "./Common";

type FormProps = {
  title: string;
  path: string;
  edit?: boolean;
  children: React.ReactNode;
};

// Як равзанаи умумӣ барои ҳамаи формаҳои профил.
function EditDialog({ title, path, edit, children }: FormProps) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const save = useSave(() => dialog.current?.close());
  return (
    <>
      <button
        type="button"
        className={path === "/users/me" ? "btn primary" : "icon"}
        title={title}
        aria-label={title}
        onClick={() => {
          save.reset();
          dialog.current?.querySelector("form")?.reset();
          dialog.current?.showModal();
        }}
      >
        {edit ? <Pencil size={16} /> : <Plus size={18} />}
        {path === "/users/me" && t.edit}
      </button>
      <dialog ref={dialog} aria-label={title}>
        <form
          className="form"
          onSubmit={(event) => {
            event.preventDefault();
            const body = Object.fromEntries(new FormData(event.currentTarget));
            save.mutate({ path, body, method: edit ? "PUT" : "POST" });
          }}
        >
          <div className="section-head">
            <h2>{title}</h2>
            <button
              type="button"
              className="icon"
              aria-label={t.close}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {children}
          {save.error && <Problem error={save.error} />}
          <button className="btn primary" disabled={save.isPending}>
            {save.isPending ? t.saving : t.save}
          </button>
        </form>
      </dialog>
    </>
  );
}

export function ProfileForm({ profile }: { profile: Profile }) {
  const { t } = useLanguage();
  return (
    <EditDialog title={t.editProfile} path="/users/me" edit>
      <div className="pair">
        <label>
          {t.firstName}
          <input name="firstName" defaultValue={profile.firstName} required />
        </label>
        <label>
          {t.lastName}
          <input name="lastName" defaultValue={profile.lastName} required />
        </label>
      </div>
      <label>
        {t.headline}
        <input name="headline" defaultValue={profile.headline} required />
      </label>
      <label>
        {t.city}
        <input name="location" defaultValue={profile.location} />
      </label>
      <label>
        {t.about}
        <textarea name="about" rows={3} defaultValue={profile.about} />
      </label>
      <label>
        {t.avatarUrl}
        <input type="url" name="avatarUrl" placeholder="https://…" defaultValue={profile.avatarUrl} />
      </label>
      <label>
        {t.coverUrl}
        <input type="url" name="coverUrl" placeholder="https://…" defaultValue={profile.coverUrl} />
      </label>
    </EditDialog>
  );
}

export function ExperienceForm({ job }: { job?: Experience }) {
  const { t } = useLanguage();
  const path = "/users/me/experience" + (job ? "/" + job.id : "");
  return (
    <EditDialog title={job ? t.editWork : t.addWork} path={path} edit={!!job}>
      <label>
        {t.position}
        <input name="position" defaultValue={job?.position} required />
      </label>
      <label>
        {t.company}
        <input name="company" defaultValue={job?.company} required />
      </label>
      <div className="pair">
        <label>
          {t.startDate}
          <input type="month" name="startDate" defaultValue={job?.startDate} required />
        </label>
        <label>
          {t.endDate}
          <input type="month" name="endDate" defaultValue={job?.endDate} />
        </label>
      </div>
      <p>{t.currentHint}</p>
      <label>
        {t.description}
        <textarea name="description" rows={3} defaultValue={job?.description} />
      </label>
    </EditDialog>
  );
}

export function EducationForm() {
  const { t } = useLanguage();
  return (
    <EditDialog title={t.addEducation} path="/users/me/education">
      <label>
        {t.school}
        <input name="school" required />
      </label>
      <label>
        {t.specialty}
        <input name="specialty" required />
      </label>
      <div className="pair">
        <label>
          {t.startYear}
          <input type="number" name="startYear" required min="1000" max="9999" />
        </label>
        <label>
          {t.endYear}
          <input type="number" name="endYear" required min="1000" max="9999" />
        </label>
      </div>
    </EditDialog>
  );
}

export function SkillForm() {
  const { t } = useLanguage();
  return (
    <EditDialog title={t.addSkill} path="/users/me/skills">
      <label>
        {t.skill}
        <input name="skill" placeholder={t.skillHint} required />
      </label>
    </EditDialog>
  );
}

export function RemoveEntry({ path, name }: { path: string; name: string }) {
  const { t } = useLanguage();
  const save = useSave();
  const skill = path === "/users/me/skills";
  return (
    <>
      <button
        className={skill ? "remove-skill" : "icon"}
        aria-label={t.delete + ": " + name}
        disabled={save.isPending}
        onClick={() => {
          if (window.confirm(t.confirmDelete.replace("{name}", () => name))) {
            save.mutate({ path, method: "DELETE", body: skill ? { skill: name } : undefined });
          }
        }}
      >
        {skill ? <X size={14} /> : <Trash2 />}
      </button>
      {save.error && <Problem error={save.error} />}
    </>
  );
}
