const path = require("node:path");
const { readData } = require("../src/utils/db");

// Ин фармон танҳо мехонад. Баъди якҷояшавӣ ҳамаи 8 файл бояд дастрас бошанд.
const directory = process.argv[2] || path.join(__dirname, "../seed");
const required = ["users", "connections", "jobs", "applications", "notifications", "messages"];
const feed = ["posts", "comments"];
const names = [...required, ...feed];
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
    if (error.code === "ENOENT" && feed.includes(name)) {
      console.log("Not included in this directory:", name + ".json");
    } else {
      console.error(name + ".json", error.message);
      process.exitCode = 1;
    }
  }
}

console.log("Checked", checked + "/" + names.length);
