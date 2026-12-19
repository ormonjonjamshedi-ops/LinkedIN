const router = require("express").Router();
const { readData, writeData, nextId } = require("../utils/db");
const { text, validUrl } = require("../utils/fields");

function jobsForUser(userId) {
  const mine = readData("applications").filter((row) => row.userId === userId);
  return readData("jobs").map(({ savedBy = [], ...job }) => ({
    ...job,
    savedByMe: savedBy.includes(userId),
    appliedByMe: mine.some((row) => row.jobId === job.id),
  }));
}

router.get("/", (req, res) => {
  const jobs = jobsForUser(req.userId);
  res.json(jobs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

router.get("/:id", (req, res) => {
  const job = jobsForUser(req.userId).find((row) => row.id === Number(req.params.id));
  if (!job) return res.status(404).json({ message: "Вакансия не найдена" });
  res.json(job);
});

function saveJob(req, res) {
  const jobs = readData("jobs");
  const job = jobs.find((item) => item.id === Number(req.params.id));
  if (!job) return res.status(404).json({ message: "Вакансия не найдена" });

  const ids = new Set(job.savedBy || []);
  if (req.method === "PUT") ids.add(req.userId);
  else ids.delete(req.userId);
  job.savedBy = [...ids];
  writeData("jobs", jobs);
  res.json({ savedByMe: ids.has(req.userId) });
}

router.put("/:id/save", saveJob);
router.delete("/:id/save", saveJob);

router.post("/:id/apply", (req, res) => {
  const jobId = Number(req.params.id);
  const userId = req.userId;
  const coverLetter = text(req.body?.coverLetter);
  const cvUrl = text(req.body?.cvUrl);
  if (!readData("jobs").some((job) => job.id === jobId)) {
    return res.status(404).json({ message: "Вакансия не найдена" });
  }
  if (!coverLetter || !validUrl(cvUrl)) {
    return res.status(400).json({ message: "Напишите письмо и укажите ссылку на резюме" });
  }
  const list = readData("applications");
  if (list.some((item) => item.jobId === jobId && item.userId === userId)) {
    return res.status(400).json({ message: "Вы уже откликнулись" });
  }
  const item = {
    id: nextId(list),
    userId,
    jobId,
    coverLetter,
    cvUrl,
    createdAt: new Date().toISOString(),
  };
  list.push(item);
  writeData("applications", list);
  res.status(201).json(item);
});

module.exports = router;
