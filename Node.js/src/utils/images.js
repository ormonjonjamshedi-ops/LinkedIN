const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const express = require("express");
const { folder } = require("./db");
const cloud = require("./cloudStore");

const uploads = path.join(folder, "uploads");
const maxBytes = 5 * 1024 * 1024;

// Номи файлро корбар интихоб мекунад, навъи онро аз муҳтавояш месанҷем.
function imageType(bytes) {
  if (bytes.length < 24) return;
  if (
    bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" &&
    bytes.toString("ascii", 12, 16) === "IHDR" &&
    bytes.subarray(-8, -4).toString("ascii") === "IEND"
  )
    return "png";
  if (
    bytes.subarray(0, 3).toString("hex") === "ffd8ff" &&
    bytes.readUInt16BE(bytes.length - 2) === 0xffd9
  )
    return "jpeg";
  if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 15) === "WEBPVP8" &&
    bytes.readUInt32LE(4) === bytes.length - 8
  )
    return "webp";
  if (["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6)) && bytes.at(-1) === 0x3b)
    return "gif";
}

// FormData аз браузер бо воситаҳои худи Node.js хонда мешавад.
function imageForm(...fields) {
  const read = express.raw({
    type: "multipart/form-data",
    limit: fields.length * maxBytes + 100 * 1024,
  });
  return [
    read,
    async (req, res, next) => {
      if (!req.is("multipart/form-data")) return next();
      let form;
      try {
        form = await new Response(req.body, {
          headers: { "Content-Type": req.get("Content-Type") },
        }).formData();
      } catch {
        return res.status(400).json({ message: "Проверьте формат и размер данных" });
      }

      req.body = Object.create(null);
      req.images = {};
      let textSize = 0;
      for (const [name, file] of form) {
        if (typeof file === "string") {
          // Баъзе браузерҳо майдони файли холиро мисли матни холӣ мефиристанд.
          if (fields.includes(name) && !file) continue;
          textSize += Buffer.byteLength(file);
          if (textSize > 100 * 1024)
            return res.status(413).json({ message: "Проверьте формат и размер данных" });
          req.body[name] = file;
          continue;
        }
        if (!file.name && !file.size) continue;
        if (file.size > maxBytes) return res.status(413).json({ message: "Фото больше 5 МБ" });
        const bytes = Buffer.from(await file.arrayBuffer());
        const type = imageType(bytes);
        if (!fields.includes(name) || req.images[name] || !type || file.type !== "image/" + type) {
          return res.status(400).json({ message: "Неверный формат изображения" });
        }
        req.images[name] = { bytes, type };
      }
      for (const field of fields) {
        if (req.body["remove_" + field] === "1") req.body[field] = "";
      }
      next();
    },
  ];
}

// Файл танҳо баъд аз санҷиши ҳуқуқ ва майдонҳои форма сабт мешавад.
function saveImages(record, images = {}) {
  for (const [field, image] of Object.entries(images)) {
    const filename = randomUUID() + "." + image.type;
    const state = cloud.current();
    if (state) {
      state.uploads.set(filename, image.bytes);
      state.dirty = true;
    } else {
      fs.mkdirSync(uploads, { recursive: true });
      fs.writeFileSync(path.join(uploads, filename), image.bytes, { flag: "wx" });
    }
    record[field] = "/uploads/" + filename;
  }
}

function removeImage(url) {
  if (!/^\/uploads\/[a-f0-9-]{36}\.(jpeg|png|webp|gif)$/.test(url)) return;
  const state = cloud.current();
  if (state) {
    state.removals.add(path.basename(url));
    state.dirty = true;
  } else {
    fs.rmSync(path.join(uploads, path.basename(url)), { force: true });
  }
}

module.exports = { uploads, imageForm, saveImages, removeImage };
