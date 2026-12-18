const { readData } = require("./db");
const { userCard } = require("./fields");

// Аз ҳар робитаи тасдиқшуда ID-и шахси дигарро мегирем.
function contactsFor(userId) {
  const users = readData("users");
  const contacts = [];
  for (const link of readData("connections")) {
    if (link.status !== "accepted") continue;
    if (link.senderId !== userId && link.receiverId !== userId) continue;
    const otherId = link.senderId === userId ? link.receiverId : link.senderId;
    const other = users.find((user) => user.id === otherId);
    if (other && other.id !== userId) contacts.push({ ...userCard(other), connectionId: link.id });
  }
  return contacts;
}

function canMessage(userId, otherId) {
  return contactsFor(userId).some((contact) => contact.id === otherId);
}

module.exports = { contactsFor, canMessage };
