const { readData, writeData } = require("../utils/db");
const { userCard } = require("../utils/fields");

function getNotifications(req, res) {
  const users = readData("users");

  const items = readData("notifications")
    .filter((item) => item.userId === req.userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((item) => {
      const user = users.find(
        (user) => user.id === item.fromUserId
      );

      return {
        ...item,
        fromUser: userCard(user),
      };
    });

  const unreadCount = items.filter(
    (item) => !item.read
  ).length;

  res.json({ items, unreadCount });
}

function readAllNotifications(req, res) {
  const items = readData("notifications");

  for (const item of items) {
    if (item.userId === req.userId) {
      item.read = true;
    }
  }

  writeData("notifications", items);

  res.status(204).end();
}

module.exports = {
  getNotifications,
  readAllNotifications,
};
