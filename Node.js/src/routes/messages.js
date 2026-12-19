const router = require("express").Router();
const messages = require("../controllers/messages");

router.get("/", messages.list);
router.get("/:userId/messages", messages.contactOnly, messages.history);
router.post("/:userId/messages", messages.contactOnly, messages.send);
router.put("/:userId/messages/read", messages.contactOnly, messages.markRead);

module.exports = router;
