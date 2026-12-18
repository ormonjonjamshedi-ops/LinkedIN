const { readData, writeData, nextId } = require("../utils/db");
const { contactsFor, canMessage } = require("../utils/contacts");
const { text } = require("../utils/fields");

// Танҳо паёмҳои байни ду шахси интихобшуда.
function between(message, first, second) {
  return (
    (message.senderId === first && message.receiverId === second) ||
    (message.senderId === second && message.receiverId === first)
  );
}

function byTime(a, b) {
  return a.createdAt.localeCompare(b.createdAt) || a.id - b.id;
}

function list(req, res) {
  const messages = readData("messages").sort(byTime);
  const conversations = contactsFor(req.userId).map((person) => {
    const lastMessage = messages.findLast((item) => between(item, req.userId, person.id));
    const unreadCount = messages.filter((item) =>
      item.receiverId === req.userId && item.senderId === person.id && !item.read
    ).length;
    return { ...person, lastMessage: lastMessage || null, unreadCount };
  });
  conversations.sort((a, b) => {
    if (!a.lastMessage) return b.lastMessage ? 1 : 0;
    if (!b.lastMessage) return -1;
    return byTime(b.lastMessage, a.lastMessage);
  });
  res.json(conversations);
}

// Ҳам пеш аз хондан ва ҳам пеш аз фиристодан тамосро месанҷем.
function contactOnly(req, res, next) {
  const otherId = Number(req.params.userId);
  if (!canMessage(req.userId, otherId)) {
    return res.status(403).json({ message: "Чат доступен только для подтверждённых контактов" });
  }
  next();
}

function history(req, res) {
  const otherId = Number(req.params.userId);
  const history = readData("messages").filter((item) => between(item, req.userId, otherId));
  res.json(history.sort(byTime));
}

function send(req, res) {
  const content = text(req.body?.text);
  if (!content || content.length > 2000) {
    return res.status(400).json({ message: "Введите сообщение от 1 до 2000 символов" });
  }

  const messages = readData("messages");
  const message = {
    id: nextId(messages),
    senderId: req.userId,
    receiverId: Number(req.params.userId),
    text: content,
    read: false,
    createdAt: new Date().toISOString(),
  };
  messages.push(message);
  writeData("messages", messages);
  res.status(201).json(message);
}

// Прочитанными становятся только полученные сообщения, уже показанные в чате.
function markRead(req, res) {
  const otherId = Number(req.params.userId);
  const lastId = req.body?.lastId;
  if (!Number.isSafeInteger(lastId) || lastId < 1) {
    return res.status(400).json({ message: "Некорректный номер сообщения" });
  }
  const messages = readData("messages");
  for (const item of messages) {
    if (item.senderId === otherId && item.receiverId === req.userId && item.id <= lastId) {
      item.read = true;
    }
  }
  writeData("messages", messages);
  res.status(204).end();
}

module.exports = { list, contactOnly, history, send, markRead };
