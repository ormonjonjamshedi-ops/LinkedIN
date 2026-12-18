const { readData, writeData, nextId } = require("./db");

function createNotification({ userId, type, fromUserId, postId }) {
  if (userId === fromUserId) return;
  const rows = readData("notifications");
  const notice = {
    id: nextId(rows),
    userId,
    type,
    fromUserId,
    postId,
    read: false,
    createdAt: new Date().toISOString(),
  };
  rows.unshift(notice);
  writeData("notifications", rows);
  return notice;
}

module.exports = createNotification;
