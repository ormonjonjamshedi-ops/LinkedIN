const router = require("express").Router();
const { readData, writeData, nextId } = require("../utils/db");
const { imageForm, saveImages, removeImage } = require("../utils/images");
const { text, validUrl, userCard } = require("../utils/fields");

router.get("/search", (req, res) => {
  const q = text(req.query.q).toLowerCase();
  if (!q) return res.json([]);
  const matches = readData("users").filter((user) => {
    const name = user.firstName + " " + user.lastName;
    return (name + " " + user.headline).toLowerCase().includes(q);
  });
  res.json(matches.map(userCard));
});

router.get("/suggestions", (req, res) => {
  const excluded = new Set([req.userId]);
  for (const row of readData("connections")) {
    if (row.status !== "accepted" && row.status !== "pending") continue;
    if (row.senderId === req.userId) excluded.add(row.receiverId);
    if (row.receiverId === req.userId) excluded.add(row.senderId);
  }
  res.json(
    readData("users")
      .filter((user) => !excluded.has(user.id))
      .map(userCard),
  );
});

router.get("/:id", (req, res) => {
  const user = readData("users").find((item) => item.id === Number(req.params.id));
  if (!user) return res.status(404).json({ message: "Профиль не найден" });
  const links = readData("connections").filter(
    (row) => row.senderId === user.id || row.receiverId === user.id,
  );
  const connection =
    user.id === req.userId
      ? null
      : links.find(
          (row) =>
            row.status !== "declined" && (row.senderId === req.userId || row.receiverId === req.userId),
        );
  const { email, passwordHash, ...profile } = user;
  const connectionsCount = links.filter((row) => row.status === "accepted").length;
  const followers = readData("follows").filter((item) => item.targetId === user.id);
  const votes = readData("endorsements").filter((item) => item.targetId === user.id);
  const endorsements = user.skills.map((skill) => {
    const matching = votes.filter((item) => item.skill === skill);
    return {
      skill,
      count: matching.length,
      endorsedByMe: matching.some((item) => item.userId === req.userId),
    };
  });
  res.json({
    ...profile,
    connectionsCount,
    connection: connection || null,
    followersCount: followers.length,
    followedByMe: followers.some((item) => item.userId === req.userId),
    endorsements,
  });
});

// Обуна ва тасдиқи малака ба рӯйхати тамосҳо таъсир намерасонанд.
function otherProfile(req, res, next) {
  req.target = readData("users").find((user) => user.id === Number(req.params.id));
  if (!req.target) return res.status(404).json({ message: "Профиль не найден" });
  if (req.target.id === req.userId) {
    return res.status(400).json({ message: "Выберите другого пользователя" });
  }
  next();
}

function follow(req, res) {
  const targetId = req.target.id;
  const rows = readData("follows");
  const mine = rows.find((item) => item.userId === req.userId && item.targetId === targetId);
  if (req.method === "DELETE") {
    writeData(
      "follows",
      rows.filter((item) => item !== mine),
    );
  } else if (!mine) {
    rows.push({ id: nextId(rows), userId: req.userId, targetId });
    writeData("follows", rows);
  }
  res.status(204).end();
}

function endorse(req, res) {
  const skill = text(req.body?.skill);
  if (!req.target.skills.includes(skill)) return res.status(404).json({ message: "Навык не найден" });
  const targetId = req.target.id;
  const rows = readData("endorsements");
  const mine = rows.find(
    (item) => item.userId === req.userId && item.targetId === targetId && item.skill === skill,
  );
  if (req.method === "DELETE") {
    writeData(
      "endorsements",
      rows.filter((item) => item !== mine),
    );
  } else if (!mine) {
    rows.push({ id: nextId(rows), userId: req.userId, targetId, skill });
    writeData("endorsements", rows);
  }
  res.status(204).end();
}

router.put("/:id/follow", otherProfile, follow);
router.delete("/:id/follow", otherProfile, follow);
router.put("/:id/endorse", otherProfile, endorse);
router.delete("/:id/endorse", otherProfile, endorse);

router.put("/me", imageForm("avatarUrl", "coverUrl"));

// ID-ро аз токен мегирем. Корбар фақат профили худашро иваз мекунад.
router.use("/me", (req, res, next) => {
  req.users = readData("users");
  req.profile = req.users.find((user) => user.id === req.userId);
  next();
});

router.put("/me", (req, res) => {
  const user = req.profile;
  const { avatarUrl, coverUrl } = user;
  const fields = ["firstName", "lastName", "headline", "location", "about", "avatarUrl", "coverUrl"];
  for (const key of fields) {
    if (req.body?.[key] === undefined) continue;
    if (typeof req.body[key] !== "string") return res.status(400).json({ message: "Ожидается текст" });
    user[key] = text(req.body[key]);
  }
  if (!user.firstName || !user.lastName || !user.headline) {
    return res.status(400).json({ message: "Укажите имя, фамилию и специализацию" });
  }
  if (
    (user.avatarUrl && user.avatarUrl !== avatarUrl && !validUrl(user.avatarUrl)) ||
    (user.coverUrl && user.coverUrl !== coverUrl && !validUrl(user.coverUrl))
  ) {
    return res.status(400).json({ message: "Нужна ссылка http или https" });
  }
  saveImages(user, req.images);
  writeData("users", req.users);
  if (avatarUrl !== user.avatarUrl) removeImage(avatarUrl);
  if (coverUrl !== user.coverUrl) removeImage(coverUrl);
  const { passwordHash, ...profile } = user;
  res.json(profile);
});

function saveExperience(req, res) {
  const jobs = req.profile.experience;
  const body = req.body || {};
  const position = text(body.position);
  const company = text(body.company);
  const startDate = text(body.startDate);
  const endDate = text(body.endDate);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/;
  if (
    !position ||
    !company ||
    !month.test(startDate) ||
    (body.endDate != null && typeof body.endDate !== "string") ||
    (endDate && (!month.test(endDate) || endDate < startDate))
  ) {
    return res.status(400).json({ message: "Проверьте должность, компанию и даты работы" });
  }

  const entry = { position, company, startDate, endDate, description: text(body.description) };
  if (req.params.expId) {
    const old = jobs.find((job) => job.id === Number(req.params.expId));
    if (!old) return res.status(404).json({ message: "Запись не найдена" });
    Object.assign(old, entry);
    writeData("users", req.users);
    return res.json(old);
  }

  const job = { id: nextId(jobs), ...entry };
  jobs.push(job);
  writeData("users", req.users);
  res.status(201).json(job);
}

router.post("/me/experience", saveExperience);
router.put("/me/experience/:expId", saveExperience);

function saveEducation(req, res) {
  const body = req.body || {};
  const school = text(body.school);
  const specialty = text(body.specialty);
  const startYear = Number(body.startYear);
  const endYear = Number(body.endYear);
  if (
    !school ||
    !specialty ||
    !Number.isInteger(startYear) ||
    !Number.isInteger(endYear) ||
    startYear < 1000 ||
    endYear > 9999 ||
    startYear > endYear
  ) {
    return res.status(400).json({ message: "Проверьте учебное заведение, специальность и годы" });
  }
  const list = req.profile.education;
  const entry = { school, specialty, startYear, endYear };
  const normalize = (value) => value.trim().replace(/\s+/g, " ").toLowerCase();
  const duplicate = list.some((row) =>
    row.id !== Number(req.params.id) &&
    normalize(row.school) === normalize(school) &&
    normalize(row.specialty) === normalize(specialty) &&
    row.startYear === startYear && row.endYear === endYear
  );
  if (duplicate) return res.status(400).json({ message: "Такая запись об образовании уже есть" });
  if (req.params.id) {
    const item = list.find((row) => row.id === Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Запись не найдена" });
    Object.assign(item, entry);
    writeData("users", req.users);
    return res.json(item);
  }

  const item = { id: nextId(list), ...entry };
  list.push(item);
  writeData("users", req.users);
  res.status(201).json(item);
}

router.post("/me/education", saveEducation);
router.put("/me/education/:id", saveEducation);

function removeEntry(req, res, list) {
  const index = list.findIndex((item) => item.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ message: "Запись не найдена" });
  list.splice(index, 1);
  writeData("users", req.users);
  res.status(204).end();
}

router.delete("/me/experience/:id", (req, res) => removeEntry(req, res, req.profile.experience));
router.delete("/me/education/:id", (req, res) => removeEntry(req, res, req.profile.education));

router.post("/me/skills", (req, res) => {
  const skills = req.profile.skills;
  const skill = text(req.body?.skill);
  if (!skill || skills.some((item) => item.toLowerCase() === skill.toLowerCase())) {
    return res.status(400).json({ message: "Введите новый навык без повторов" });
  }
  skills.push(skill);
  writeData("users", req.users);
  res.status(201).json({ skills });
});

router.delete("/me/skills", (req, res) => {
  const skills = req.profile.skills;
  const index = skills.indexOf(text(req.body?.skill));
  if (index === -1) return res.status(404).json({ message: "Навык не найден" });
  const removed = skills[index];
  const votes = readData("endorsements");
  writeData(
    "endorsements",
    votes.filter((row) => row.targetId !== req.userId || row.skill !== removed),
  );
  skills.splice(index, 1);
  writeData("users", req.users);
  res.json({ skills });
});

module.exports = router;
