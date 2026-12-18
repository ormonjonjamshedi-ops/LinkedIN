const router = require("express").Router();
const { readData, writeData, nextId } = require("../utils/db");
const { userCard } = require("../utils/fields");
const notify = require("../utils/createNotification");

router.get("/", (req, res) => {
  const users = readData("users");
  const contacts = [];
  for (const link of readData("connections")) {
    if (link.status !== "accepted") continue;
    if (link.senderId !== req.userId && link.receiverId !== req.userId) continue;
    const otherId = link.senderId === req.userId ? link.receiverId : link.senderId;
    const other = users.find((user) => user.id === otherId);
    if (other) contacts.push({ ...userCard(other), connectionId: link.id });
  }
  res.json(contacts);
});

router.get("/requests", (req, res) => {
  const users = readData("users");
  const incoming = readData("connections").filter(
    (link) => link.receiverId === req.userId && link.status === "pending",
  );
  res.json(
    incoming.map((link) => ({
      ...userCard(users.find((user) => user.id === link.senderId)),
      connectionId: link.id,
    })),
  );
});

router.post("/:userId", (req, res) => {
  const senderId = req.userId;
  const receiverId = Number(req.params.userId);
  if (senderId === receiverId) return res.status(400).json({ message: "Нельзя добавить себя" });
  if (!readData("users").some((user) => user.id === receiverId)) {
    return res.status(404).json({ message: "Пользователь не найден" });
  }

  const links = readData("connections");
  const exists = links.some((link) => {
    const direct = link.senderId === senderId && link.receiverId === receiverId;
    const reverse = link.senderId === receiverId && link.receiverId === senderId;
    return (direct || reverse) && link.status !== "declined";
  });
  if (exists) return res.status(400).json({ message: "Контакт или заявка уже есть" });

  const link = {
    id: nextId(links),
    senderId,
    receiverId,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  links.push(link);
  writeData("connections", links);
  notify({ userId: receiverId, fromUserId: senderId, type: "request" });
  res.status(201).json(link);
});

// Танҳо қабулкунандаи дархост ба он ҷавоб дода метавонад.
function answer(req, res, status) {
  const links = readData("connections");
  const link = links.find((item) => item.id === Number(req.params.id));
  if (!link) return res.status(404).json({ message: "Заявка не найдена" });
  if (link.receiverId !== req.userId) return res.status(403).json({ message: "Это не ваша заявка" });
  if (link.status !== "pending") return res.status(400).json({ message: "Заявка уже рассмотрена" });
  link.status = status;
  writeData("connections", links);
  if (status === "accepted") {
    notify({ userId: link.senderId, fromUserId: req.userId, type: "accepted" });
  }
  res.json(link);
}

router.put("/:id/accept", (req, res) => answer(req, res, "accepted"));
router.put("/:id/decline", (req, res) => answer(req, res, "declined"));

router.delete("/:id", (req, res) => {
  const links = readData("connections");
  const link = links.find((item) => item.id === Number(req.params.id));
  if (!link) return res.status(404).json({ message: "Связь не найдена" });
  if (link.senderId !== req.userId && link.receiverId !== req.userId) {
    return res.status(403).json({ message: "Нет доступа" });
  }
  writeData(
    "connections",
    links.filter((item) => item.id !== link.id),
  );
  res.status(204).end();
});

module.exports = router;
