const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { audience } = require("../utils/cloudStore");
const { readData, writeData, nextId } = require("../utils/db");

function result(user) {
  const { passwordHash, ...account } = user;
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "12h", ...(audience ? { audience } : {}) });
  return { token, user: account };
}

async function register(req, res) {
  const { firstName, lastName, headline, email, password } = req.body || {};
  for (const field of ["firstName", "lastName", "headline", "email", "password"]) {
    const value = req.body?.[field];
    if (typeof value !== "string" || !value.trim()) {
      return res.status(400).json({ field, message: "Заполните все поля" });
    }
  }
  const address = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    return res.status(400).json({ field: "email", message: "Проверьте почту" });
  }
  if (password.length < 6 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ field: "password", message: "Пароль от 6 символов и до 72 байт" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const users = readData("users");
  if (users.some((user) => user.email === address)) {
    return res.status(400).json({ field: "email", message: "Эта почта уже занята" });
  }
  const user = {
    id: nextId(users),
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    headline: headline.trim(),
    email: address,
    passwordHash,
    location: "",
    about: "",
    avatarUrl: "",
    coverUrl: "",
    experience: [],
    education: [],
    skills: [],
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  writeData("users", users);
  res.status(201).json(result(user));
}

// Ҳар IP пас аз даҳ кӯшиши нодуруст то охири дақиқа интизор мешавад.
const attempts = new Map();

async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string" || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: "Проверьте почту и пароль" });
  }
  const now = Date.now();
  for (const [ip, entry] of attempts) {
    if (entry.until <= now) attempts.delete(ip);
  }
  const entry = attempts.get(req.ip) || { count: 0, until: now + 60000 };
  if (entry.count >= 10) {
    res.set("Retry-After", String(Math.ceil((entry.until - now) / 1000)));
    return res.status(429).json({ message: "Слишком много попыток входа" });
  }
  entry.count++;
  attempts.set(req.ip, entry);
  const user = readData("users").find((row) => row.email === email.trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: "Неверная почта или пароль" });
  }
  attempts.delete(req.ip);
  res.json(result(user));
}

module.exports = { register, login };
