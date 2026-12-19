const path = require("node:path");
const fs = require("node:fs");
const envFile = path.join(__dirname, "../.env");
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
const { readData, folder } = require("../src/utils/db");

const target = process.argv[2] || "seed";
const directory = target === "data" ? folder : path.resolve(target);
const names = [
  "users",
  "connections",
  "jobs",
  "applications",
  "notifications",
  "messages",
  "posts",
  "comments",
  "follows",
  "endorsements",
];
let checked = 0;
const tables = {};
const allIds = {};

for (const name of names) {
  try {
    const rows = readData(name, directory);
    const ids = new Set();
    for (const row of rows) {
      if (!Number.isSafeInteger(row?.id) || row.id < 1 || ids.has(row.id)) {
        throw new Error("Missing, invalid or duplicate id");
      }
      ids.add(row.id);
    }
    console.log("OK", name + ".json", rows.length);
    tables[name] = rows;
    allIds[name] = ids;
    checked++;
  } catch (error) {
    console.error(name + ".json", error.message);
    process.exitCode = 1;
  }
}

console.log("Checked", checked + "/" + names.length);
if (checked !== names.length) process.exit(1);

// Санҷем, ки ҳар шарҳ пост ва ҳар паём фиристандаву қабулкунанда дорад.
const links = {
  userId: "users", authorId: "users", fromUserId: "users", targetId: "users",
  senderId: "users", receiverId: "users", postId: "posts", jobId: "jobs",
};
const required = {
  connections: ["senderId", "receiverId"],
  applications: ["userId", "jobId"],
  notifications: ["userId", "fromUserId"],
  messages: ["senderId", "receiverId"],
  posts: ["authorId"],
  comments: ["authorId", "postId"],
  follows: ["userId", "targetId"],
  endorsements: ["userId", "targetId"],
};

for (const name of names) {
  for (const row of tables[name]) {
    function problem(field) {
      console.error(name + ".json #" + row.id + ": invalid " + field);
      process.exitCode = 1;
    }
    for (const field of required[name] || []) {
      if (!allIds[links[field]].has(row[field])) problem(field);
    }
    if (name === "notifications" && ["comment", "like"].includes(row.type)) {
      if (!allIds.posts.has(row.postId)) problem("postId");
    }
    if (name === "endorsements") {
      const person = tables.users.find((user) => user.id === row.targetId);
      if (!person?.skills.includes(row.skill)) problem("skill");
    }
    for (const field of ["likes", "bookmarks", "savedBy", "reposts"]) {
      const list = row[field] || [];
      const ids = field === "reposts" ? list.map((item) => item.userId) : list;
      if (ids.some((id) => !allIds.users.has(id)) || new Set(ids).size !== ids.length) problem(field);
    }
  }
}
if (!process.exitCode) console.log("OK references");
