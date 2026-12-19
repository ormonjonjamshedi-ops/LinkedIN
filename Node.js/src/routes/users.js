const router = require("express").Router();
const { imageForm } = require("../utils/images");
const {
  searchUsers,
  getSuggestions,
  getProfile,
  otherProfile,
  follow,
  endorse,
  loadOwnProfile,
  updateProfile,
  saveExperience,
  saveEducation,
  removeExperience,
  removeEducation,
  addSkill,
  removeSkill,
} = require("../controllers/users");

router.get("/search", searchUsers);
router.get("/suggestions", getSuggestions);
router.get("/:id", getProfile);
router.put("/:id/follow", otherProfile, follow);
router.delete("/:id/follow", otherProfile, follow);
router.put("/:id/endorse", otherProfile, endorse);
router.delete("/:id/endorse", otherProfile, endorse);
router.put("/me", imageForm("avatarUrl", "coverUrl"));
router.use("/me", loadOwnProfile);
router.put("/me", updateProfile);
router.post("/me/experience", saveExperience);
router.put("/me/experience/:expId", saveExperience);
router.post("/me/education", saveEducation);
router.put("/me/education/:id", saveEducation);
router.delete("/me/experience/:id", removeExperience);
router.delete("/me/education/:id", removeEducation);
router.post("/me/skills", addSkill);
router.delete("/me/skills", removeSkill);

module.exports = router;
