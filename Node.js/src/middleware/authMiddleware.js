const jwt = require("jsonwebtoken");
const { audience } = require("../utils/cloudStore");
const { readData } = require("../utils/db");

module.exports = function authMiddleware(req, res, next) {
  const header = req.get("Authorization") || "";
  if (!header.startsWith("Bearer ")) return res.status(401).json({ message: "Нужен вход" });
  try {
    req.userId = jwt.verify(header.slice(7), process.env.JWT_SECRET, { algorithms: ["HS256"], ...(audience ? { audience } : {}) }).id;
  } catch {
    return res.status(401).json({ message: "Войдите заново" });
  }
  const user = readData("users").find((row) => row.id === req.userId);
  if (!user) return res.status(401).json({ message: "Аккаунт не найден" });
  const { passwordHash, ...account } = user;
  req.user = account;
  next();
};
