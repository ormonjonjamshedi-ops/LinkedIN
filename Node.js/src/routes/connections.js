const router = require("express").Router();
const {
  getConnections,
  getRequests,
  sendRequest,
  acceptRequest,
  declineRequest,
  removeConnection,
} = require("../controllers/connections");

router.get("/", getConnections);
router.get("/requests", getRequests);
router.post("/:userId", sendRequest);
router.put("/:id/accept", acceptRequest);
router.put("/:id/decline", declineRequest);
router.delete("/:id", removeConnection);

module.exports = router;
