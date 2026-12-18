"use client";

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
        {path === "/users/me" && "Редактировать"}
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
              aria-label="Закрыть"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {children}
          {save.error && <Problem error={save.error} />}
          <button className="btn primary" disabled={save.isPending}>
            {save.isPending ? "Сохраняем…" : "Сохранить"}
          </button>
        </form>
      </dialog>
    </>
  );
}

export function ProfileForm({ profile }: { profile: Profile }) {
  return (
    <EditDialog title="Редактировать профиль" path="/users/me" edit>
      <div className="pair">
        <label>
          Имя
          <input name="firstName" defaultValue={profile.firstName} required />
        </label>
        <label>
          Фамилия
          <input name="lastName" defaultValue={profile.lastName} required />
        </label>
      </div>
      <label>
        Специализация
        <input name="headline" defaultValue={profile.headline} required />
      </label>
      <label>
        Город
        <input name="location" defaultValue={profile.location} />
      </label>
      <label>
        О себе
        <textarea name="about" rows={3} defaultValue={profile.about} />
      </label>
      <label>
        Ссылка на фотографию
        <input type="url" name="avatarUrl" placeholder="https://…" defaultValue={profile.avatarUrl} />
      </label>
      <label>
        Ссылка на обложку
        <input type="url" name="coverUrl" placeholder="https://…" defaultValue={profile.coverUrl} />
      </label>
    </EditDialog>
  );
}

export function ExperienceForm({ job }: { job?: Experience }) {
  const path = "/users/me/experience" + (job ? "/" + job.id : "");
  return (
    <EditDialog title={job ? "Изменить опыт работы" : "Добавить опыт работы"} path={path} edit={!!job}>
      <label>
        Должность
        <input name="position" defaultValue={job?.position} required />
      </label>
      <label>
        Компания
        <input name="company" defaultValue={job?.company} required />
      </label>
      <div className="pair">
        <label>
          Начало
          <input type="month" name="startDate" defaultValue={job?.startDate} required />
        </label>
        <label>
          Окончание
          <input type="month" name="endDate" defaultValue={job?.endDate} />
        </label>
      </div>
      <p>Если работаете здесь сейчас, оставьте окончание пустым.</p>
      <label>
        Описание
        <textarea name="description" rows={3} defaultValue={job?.description} />
      </label>
    </EditDialog>
  );
}

export function EducationForm() {
  return (
    <EditDialog title="Добавить образование" path="/users/me/education">
      <label>
        Учебное заведение
        <input name="school" required />
      </label>
      <label>
        Специальность
        <input name="specialty" required />
      </label>
      <div className="pair">
        <label>
          Год начала
          <input type="number" name="startYear" required min="1000" max="9999" />
        </label>
        <label>
          Год окончания
          <input type="number" name="endYear" required min="1000" max="9999" />
        </label>
      </div>
    </EditDialog>
  );
}

export function SkillForm() {
  return (
    <EditDialog title="Добавить навык" path="/users/me/skills">
      <label>
        Навык
        <input name="skill" placeholder="Например, JavaScript" required />
      </label>
    </EditDialog>
  );
}

export function RemoveEntry({ path, name }: { path: string; name: string }) {
  const save = useSave();
  const skill = path === "/users/me/skills";
  return (
    <>
      <button
        className={skill ? "remove-skill" : "icon"}
        aria-label={"Удалить: " + name}
        disabled={save.isPending}
        onClick={() => {
          if (window.confirm("Удалить «" + name + "»?")) {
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
