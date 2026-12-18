const path = require("node:path");
const { readData } = require("../src/utils/db");

// Ин фармон фақат сохтор ва ID-ҳоро месанҷад.
const directory = process.argv[2] || path.join(__dirname, "../seed");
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
    checked++;
  } catch (error) {
    console.error(name + ".json", error.message);
    process.exitCode = 1;
  }
}

console.log("Checked", checked + "/" + names.length);
