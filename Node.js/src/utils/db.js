const fs = require("node:fs");
const path = require("node:path");

const folder = process.env.DATA_DIR || path.join(__dirname, "../../data");
const seed = path.join(__dirname, "../../seed");

// Танҳо дар оғози аввал маълумоти намунавиро нусха мегирем.
function prepareData() {
  fs.mkdirSync(folder, { recursive: true });
  for (const name of fs.readdirSync(seed)) {
    const file = path.join(folder, name);
    if (name.endsWith(".json") && !fs.existsSync(file)) {
      fs.copyFileSync(path.join(seed, name), file);
    }
  }

  if (!process.env.JWT_SECRET) {
    const file = path.join(folder, ".secret");
    if (!fs.existsSync(file)) {
      const secret = require("node:crypto").randomBytes(32).toString("hex");
      fs.writeFileSync(file, secret, { mode: 0o600 });
    }
    process.env.JWT_SECRET = fs.readFileSync(file, "utf8");
  }
}

function nextId(rows) {
  return Math.max(0, ...rows.map((row) => row.id)) + 1;
}

// Номи файлро танҳо аз код мегирем. Ҳар файл рӯйхати сабтҳост.
function readData(name, directory = folder) {
  const file = path.join(directory, name + ".json");
  const rows = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(rows)) throw new Error(name + ".json: expected an array");
  return rows;
}

function writeData(name, rows) {
  const file = path.join(folder, name + ".json");
  fs.writeFileSync(file + ".tmp", JSON.stringify(rows, null, 4));
  fs.renameSync(file + ".tmp", file);
}

module.exports = { folder, prepareData, readData, writeData, nextId };
