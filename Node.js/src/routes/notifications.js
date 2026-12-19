const express = require("express");

const router = express.Router();

const {
  getNotifications,
  readAllNotifications,
} = require("../controllers/notifications");

router.get("/", getNotifications);

router.put("/read-all", readAllNotifications);

module.exports = router;
