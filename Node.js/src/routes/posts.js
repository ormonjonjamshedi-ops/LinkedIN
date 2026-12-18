const express = require("express");
const router = express.Router();
const {
  getPosts, createPost, findPost, checkAuthor, updatePost,
  deletePost, bookmark, repost, toggleLike, getComments, addComment,
} = require("../controllers/posts");

router.get("/", getPosts);
router.post("/", createPost);
router.put("/:id", findPost, checkAuthor, updatePost);
router.delete("/:id", findPost, checkAuthor, deletePost);
router.put("/:id/bookmark", findPost, bookmark);
router.delete("/:id/bookmark", findPost, bookmark);
router.put("/:id/repost", findPost, repost);
router.delete("/:id/repost", findPost, repost);
router.post("/:id/like", findPost, toggleLike);
router.get("/:id/comments", findPost, getComments);
router.post("/:id/comments", findPost, addComment);

module.exports = router;
