const fs = require("node:fs");
const path = require("node:path");

// Танзимоти маҳаллӣ танҳо ҳангоми оғоз кардани сервер хонда мешаванд.
const envFile = path.join(__dirname, ".env");
if (require.main === module && fs.existsSync(envFile)) process.loadEnvFile(envFile);

const express = require("express");
const cors = require("cors");

const { prepareData } = require("./src/utils/db");
const { uploads } = require("./src/utils/images");
const auth = require("./src/middleware/authMiddleware");
const errorHandler = require("./src/middleware/errorHandler");
const { cloudDatabase, cloudImage } = require("./src/utils/cloudStore");

prepareData();

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
}));

app.use(express.json({ limit: "100kb" }));
app.use("/api", cloudDatabase);

app.use("/api/auth", require("./src/routes/auth"));
app.use("/api", auth);

// Аксҳои боршуда ҳам танҳо пас аз воридшавӣ кушода мешаванд.
app.get("/api/uploads/:name", cloudImage);
app.use("/api/uploads", express.static(uploads, {
  index: false,
  setHeaders: (res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
  },
}));

// Dev 1
app.use("/api/users", require("./src/routes/users"));
app.use("/api/connections", require("./src/routes/connections"));
app.use("/api/jobs", require("./src/routes/jobs"));

// Dev 2
app.use("/api/posts", require("./src/routes/posts"));
app.use("/api/conversations", require("./src/routes/messages"));
app.use("/api/notifications", require("./src/routes/notifications"));

// 404
app.use((req, res) => {
  res.status(404).json({
    message: "Маршрут не найден",
  });
});

// Error Handler
app.use(errorHandler);

// Server
if (require.main === module) {
  const port = process.env.PORT || 4000;

  app.listen(port, "localhost", () => {
    console.log("SkillLink API: http://localhost:" + port + "/api");
  });
}

module.exports = app;
