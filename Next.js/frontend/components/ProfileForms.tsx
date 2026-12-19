"use client";

import { useLanguage } from "@/i18n/Language";
import { useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import ImagePicker from "./ImagePicker";
import { useSave } from "@/lib/api";
import type { Education, Experience, Profile } from "@/lib/types";
import { Problem, RemoveButton } from "./Common";

type FormProps = {
  title: string;
  path: string;
  edit?: boolean;
  children: React.ReactNode;
};

// Як равзанаи умумӣ барои ҳамаи формаҳои профил.
function EditDialog({ title, path, edit, children }: FormProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const save = useSave(() => setOpen(false));
  const profile = path === "/users/me";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) save.reset();
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          title={title}
          aria-label={title}
          variant={profile ? "default" : "ghost"}
          size={profile ? "default" : "icon-sm"}
          className={profile ? "edit-profile" : "tool"}
        >
          {edit ? <Pencil /> : <Plus className="size-[19px]" />}
          {profile && t.edit}
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="max-h-[90dvh] overflow-y-auto rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3">
          <DialogTitle className="text-xl">{title}</DialogTitle>
          <DialogClose asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t.close}>
              <X />
            </Button>
          </DialogClose>
        </div>
        <form
          className="form"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const body = profile ? form : Object.fromEntries(form);
            save.mutate({ path, body, method: edit ? "PUT" : "POST" });
          }}
        >
          <fieldset className="contents" disabled={save.isPending}>
            {children}
          </fieldset>
          {save.error && <Problem error={save.error} />}
          <Button size="lg" disabled={save.isPending}>
            {save.isPending ? t.saving : t.save}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ProfileForm({ profile }: { profile: Profile }) {
  const { t } = useLanguage();
  return (
    <EditDialog title={t.editProfile} path="/users/me" edit>
      <div className="pair">
        <label>
          {t.firstName}
          <Input name="firstName" defaultValue={profile.firstName} required />
        </label>
        <label>
          {t.lastName}
          <Input name="lastName" defaultValue={profile.lastName} required />
        </label>
      </div>
      <label>
        {t.headline}
        <Input name="headline" defaultValue={profile.headline} required />
      </label>
      <label>
        {t.city}
        <Input name="location" defaultValue={profile.location} />
      </label>
      <label>
        {t.about}
        <Textarea name="about" rows={3} defaultValue={profile.about} />
      </label>
      <ImagePicker name="avatarUrl" label={t.avatarPhoto} value={profile.avatarUrl} />
      <ImagePicker name="coverUrl" label={t.coverPhoto} value={profile.coverUrl} />
      <p className="text-xs text-muted-foreground">{t.imageHint}</p>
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
        <Input name="position" defaultValue={job?.position} required />
      </label>
      <label>
        {t.company}
        <Input name="company" defaultValue={job?.company} required />
      </label>
      <div className="pair">
        <label>
          {t.startDate}
          <Input type="month" name="startDate" defaultValue={job?.startDate} required />
        </label>
        <label>
          {t.endDate}
          <Input type="month" name="endDate" defaultValue={job?.endDate} />
        </label>
      </div>
      <p>{t.currentHint}</p>
      <label>
        {t.description}
        <Textarea name="description" rows={3} defaultValue={job?.description} />
      </label>
    </EditDialog>
  );
}

export function EducationForm({ item }: { item?: Education }) {
  const { t } = useLanguage();
  const path = "/users/me/education" + (item ? "/" + item.id : "");
  return (
    <EditDialog title={item ? t.editEducation : t.addEducation} path={path} edit={!!item}>
      <label>
        {t.school}
        <Input name="school" defaultValue={item?.school} required />
      </label>
      <label>
        {t.specialty}
        <Input name="specialty" defaultValue={item?.specialty} required />
      </label>
      <div className="pair">
        <label>
          {t.startYear}
          <Input
            type="number"
            name="startYear"
            defaultValue={item?.startYear}
            required
            min="1000"
            max="9999"
          />
        </label>
        <label>
          {t.endYear}
          <Input
            type="number"
            name="endYear"
            defaultValue={item?.endYear}
            required
            min="1000"
            max="9999"
          />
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
        <Input name="skill" placeholder={t.skillHint} required />
      </label>
    </EditDialog>
  );
}

export function RemoveEntry({ path, name }: { path: string; name: string }) {
  const { t } = useLanguage();
  const skill = path === "/users/me/skills";
  return (
    <RemoveButton
      path={path}
      body={skill ? { skill: name } : undefined}
      className={skill ? "remove-skill" : "icon tool"}
      label={t.delete + ": " + name}
      action={t.delete}
    >
      {skill ? <X size={14} /> : <Trash2 />}
    </RemoveButton>
  );
}
