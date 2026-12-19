const router = require("express").Router();
const {
  getJobs,
  getJob,
  saveJob,
  applyForJob,
} = require("../controllers/jobs");

router.get("/", getJobs);
router.get("/:id", getJob);
router.put("/:id/save", saveJob);
router.delete("/:id/save", saveJob);
router.post("/:id/apply", applyForJob);

module.exports = router;
