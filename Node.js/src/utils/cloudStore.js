const fs = require("node:fs");
const path = require("node:path");
const { AsyncLocalStorage } = require("node:async_hooks");
const { Readable } = require("node:stream");

const scope = new AsyncLocalStorage();
const active = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const audience = active ? "skilllink-cloud-v1" : undefined;
const databasePath = "skilllink/database-v1.json";
const options = { access: "private" };
const seed = path.join(__dirname, "../../seed");

function initialState() {
  const tables = {};
  let lastId = 0;
  for (const name of fs.readdirSync(seed)) {
    if (!name.endsWith(".json")) continue;
    const rows = JSON.parse(fs.readFileSync(path.join(seed, name), "utf8"));
    tables[name.slice(0, -5)] = rows;
    for (const row of rows) {
      lastId = Math.max(lastId, row.id);
      for (const item of [...(row.experience || []), ...(row.education || [])]) {
        lastId = Math.max(lastId, item.id);
      }
    }
  }
  return { tables, lastId };
}

async function loadState(blob, writable) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const saved = await blob.get(databasePath, { ...options, useCache: false });
    let data = saved ? await new Response(saved.stream).json() : initialState();
    let etag = saved?.blob.etag;

    // A CDN may return a weak ETag while conditional writes require the
    // strong version from Blob metadata. Never overwrite without that version.
    if (saved && writable && (!etag || etag.startsWith("W/"))) {
      const before = await blob.head(saved.blob.url);
      if (!before.etag || before.etag.startsWith("W/")) {
        throw new Error("Missing strong storage ETag");
      }

      if (etag && etag.slice(2) === before.etag) {
        etag = before.etag;
      } else {
        const fresh = await blob.get(databasePath, { ...options, useCache: false });
        if (!fresh) continue;
        data = await new Response(fresh.stream).json();
        const after = await blob.head(fresh.blob.url);
        if (before.etag !== after.etag) continue;
        etag = after.etag;
      }
    }

    return {
      data, etag, dirty: false,
      uploads: new Map(),
      removals: new Set(),
    };
  }
  throw new Error("Precondition failed: storage changed during read");
}

function current() {
  return scope.getStore();
}

async function saveState(blob, state) {
  const added = [];
  try {
    for (const [name, bytes] of state.uploads) {
      await blob.put("skilllink/uploads/" + name, bytes, {
        ...options, addRandomSuffix: false, allowOverwrite: false,
        contentType: "image/" + path.extname(name).slice(1),
      });
      added.push(name);
    }
    await blob.put(databasePath, JSON.stringify(state.data), {
      ...options, addRandomSuffix: false, contentType: "application/json",
      allowOverwrite: Boolean(state.etag),
      ...(state.etag ? { ifMatch: state.etag } : {}),
    });
  } catch (error) {
    await Promise.allSettled(added.map((name) => blob.del("skilllink/uploads/" + name)));
    throw error;
  }
  await Promise.allSettled(
    [...state.removals].map((name) => blob.del("skilllink/uploads/" + name))
  );
}

// Let existing controllers keep their synchronous JSON CRUD API.
// A response is sent only after the storage operation succeeds.
async function cloudDatabase(req, res, next) {
  if (!active) {
    if (process.env.VERCEL === "1") return res.status(503).json({ message: "Хранилище не настроено" });
    return next();
  }
  try {
    const blob = await import("@vercel/blob");
    const state = await loadState(blob, !["GET", "HEAD", "OPTIONS"].includes(req.method));
    const end = res.end;
    res.end = function (...args) {
      res.end = end;
      if (!state.dirty || res.statusCode >= 400) return end.apply(res, args);
      saveState(blob, state).then(
        () => end.apply(res, args),
        (error) => {
          console.error("SkillLink storage write:", error.name, String(error.message).replace(/vercel_blob_rw_[A-Za-z0-9_-]+/g, "[redacted]").replace(/https?:\/\/\S+/g, "[url]").slice(0, 200));
          const conflict = /Precondition|AlreadyExists|already exists|etag/i.test(error.name + " " + error.message);
          res.removeHeader("Content-Length");
          res.removeHeader("ETag");
          res.status(conflict ? 409 : 503).json({
            message: conflict ? "Данные изменились. Повторите действие." : "Хранилище временно недоступно",
          });
        }
      );
      return res;
    };
    scope.run(state, next);
  } catch (error) {
    console.error("SkillLink storage read:", error.name);
    res.status(503).json({ message: "Хранилище временно недоступно" });
  }
}

async function cloudImage(req, res, next) {
  if (!active) return next();
  const name = req.params.name;
  if (!/^[a-f0-9-]{36}\.(jpeg|png|webp|gif)$/.test(name)) return res.sendStatus(404);
  try {
    const blob = await import("@vercel/blob");
    const file = await blob.get("skilllink/uploads/" + name, options);
    if (!file || file.statusCode !== 200 || !file.stream) return res.sendStatus(404);
    res.set("Content-Type", file.blob.contentType || "application/octet-stream");
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Cache-Control", "private, no-store");
    Readable.fromWeb(file.stream).on("error", next).pipe(res);
  } catch (error) {
    next(error);
  }
}

module.exports = { active, audience, current, cloudDatabase, cloudImage };
