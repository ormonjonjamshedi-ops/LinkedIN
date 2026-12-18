const router = require("express").Router();
const posts = require("../controllers/posts");

router.get("/", posts.list);
router.post("/", posts.save);
router.put("/:id", posts.findPost, posts.ownerOnly, posts.save);
router.delete("/:id", posts.findPost, posts.ownerOnly, posts.remove);
router.post("/:id/like", posts.findPost, posts.like);
router.get("/:id/comments", posts.findPost, posts.comments);
router.post("/:id/comments", posts.findPost, posts.addComment);

module.exports = router;
