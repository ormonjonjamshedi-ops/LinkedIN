const router = require("express").Router();
const { register, login } = require("../controllers/auth");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/register", register);
router.post("/login", login);
router.get("/me", authMiddleware, (req, res) => res.json(req.user));
module.exports = router;
