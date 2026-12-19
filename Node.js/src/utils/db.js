const fs = require("node:fs");
const path = require("node:path");
const cloud = require("./cloudStore");

const folder = process.env.DATA_DIR || path.join(__dirname, "../../data");
const seed = path.join(__dirname, "../../seed");
const counter = path.join(folder, ".last-id");

// Танҳо дар оғози аввал маълумоти намунавиро нусха мегирем.
function prepareData() {
  fs.mkdirSync(folder, { recursive: true });
  for (const name of fs.readdirSync(seed)) {
    const file = path.join(folder, name);
    if (name.endsWith(".json") && !fs.existsSync(file)) {
      fs.copyFileSync(path.join(seed, name), file);
    }
  }

  // Дар нусхаи пешина ҳисобкунак набуд. ID-и сабтҳои мавҷударо нигоҳ медорем.
  if (!fs.existsSync(counter)) {
    let last = 0;
    for (const name of fs.readdirSync(seed)) {
      if (!name.endsWith(".json")) continue;
      for (const row of readData(name.slice(0, -5))) {
        last = Math.max(last, row.id);
        for (const item of [...(row.experience || []), ...(row.education || [])]) {
          last = Math.max(last, item.id);
        }
      }
    }
    fs.writeFileSync(counter, String(last));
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
  const state = cloud.current();
  if (state) {
    let last = state.data.lastId;
    for (const row of rows) last = Math.max(last, row.id);
    const id = last + 1;
    if (!Number.isSafeInteger(id)) throw new Error("Invalid ID counter");
    state.data.lastId = id;
    state.dirty = true;
    return id;
  }
  // Ҳазфи сабт ҳисобкунакро ба қафо намегардонад.
  let last = Number(fs.readFileSync(counter, "utf8"));
  for (const row of rows) last = Math.max(last, row.id);
  const id = last + 1;
  if (!Number.isSafeInteger(id)) throw new Error("Invalid ID counter");
  fs.writeFileSync(counter + ".tmp", String(id));
  fs.renameSync(counter + ".tmp", counter);
  return id;
}

// Номи файлро танҳо аз код мегирем. Ҳар файл рӯйхати сабтҳост.
function readData(name, directory = folder) {
  const state = cloud.current();
  if (state && directory === folder) {
    const rows = state.data.tables[name];
    if (!Array.isArray(rows)) throw new Error(name + ": expected an array");
    return structuredClone(rows);
  }
  const file = path.join(directory, name + ".json");
  const rows = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(rows)) throw new Error(name + ".json: expected an array");
  return rows;
}

function writeData(name, rows) {
  const state = cloud.current();
  if (state) {
    state.data.tables[name] = structuredClone(rows);
    state.dirty = true;
    return;
  }
  const file = path.join(folder, name + ".json");
  fs.writeFileSync(file + ".tmp", JSON.stringify(rows, null, 4));
  fs.renameSync(file + ".tmp", file);
}

module.exports = { folder, prepareData, readData, writeData, nextId };
