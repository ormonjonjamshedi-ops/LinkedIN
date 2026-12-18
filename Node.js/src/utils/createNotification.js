const { readData, writeData } = require("./db");

function createNotification({ userId, type, fromUserId, postId }) {
  if (userId === fromUserId) return;
  const rows = readData("notifications");
  const id = Math.max(0, ...rows.map((row) => row.id)) + 1;
  const notice = {
    id,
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
