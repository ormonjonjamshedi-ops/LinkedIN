const { readData, writeData, nextId } = require("../utils/db");
const { text, validUrl, userCard } = require("../utils/fields");
const createNotification = require("../utils/createNotification");

function postCard(post, userId, users, comments) {
  const { likes, ...fields } = post;
  const author = users.find((user) => user.id === post.authorId);
  return {
    ...fields,
    author: userCard(author),
    likesCount: likes.length,
    likedByMe: likes.includes(userId),
    commentsCount: comments.filter((item) => item.postId === post.id).length,
  };
}

function getPosts(req, res) {
  const users = readData("users");
  const comments = readData("comments");
  const posts = readData("posts");
  posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
  res.json(posts.map((post) => postCard(post, req.userId, users, comments)));
}

// Один поиск для всех действий с публикацией.
function findPost(req, res, next) {
  req.posts = readData("posts");
  req.post = req.posts.find((post) => post.id === Number(req.params.id));
  if (!req.post) return res.status(404).json({ message: "Публикация не найдена" });
  next();
}

function checkAuthor(req, res, next) {
  if (req.post.authorId !== req.userId) {
    return res.status(403).json({ message: "Изменить или удалить пост может только автор" });
  }
  next();
}

function save(req, res) {
  const content = text(req.body?.text);
  const imageUrl = req.body?.imageUrl === undefined ? req.post?.imageUrl || "" : req.body.imageUrl;
  if (!content || content.length > 3000) {
    return res.status(400).json({ message: "Введите текст от 1 до 3000 символов" });
  }
  if (typeof imageUrl !== "string" || imageUrl.length > 2048 || (imageUrl && imageUrl !== "/cover.svg" && !validUrl(imageUrl))) {
    return res.status(400).json({ message: "Укажите ссылку на изображение через http или https" });
  }

  const posts = req.posts || readData("posts");
  const now = new Date().toISOString();
  const post = req.post || { id: nextId(posts), authorId: req.userId, likes: [], createdAt: now };
  post.text = content;
  post.imageUrl = imageUrl.trim();
  post.updatedAt = now;
  if (!req.post) posts.push(post);
  writeData("posts", posts);
  res.status(req.post ? 200 : 201).json(postCard(post, req.userId, [req.user], readData("comments")));
}

function deletePost(req, res) {
  const id = req.post.id;
  writeData("posts", req.posts.filter((post) => post.id !== id));
  writeData("comments", readData("comments").filter((row) => row.postId !== id));
  writeData("notifications", readData("notifications").filter((row) => row.postId !== id));
  res.status(204).end();
}

function toggleLike(req, res) {
  const post = req.post;
  const liked = post.likes.includes(req.userId);
  if (liked) {
    post.likes = post.likes.filter((id) => id !== req.userId);
  } else {
    post.likes.push(req.userId);
  }
  writeData("posts", req.posts);
  if (!liked) {
    createNotification({ userId: post.authorId, type: "like", fromUserId: req.userId, postId: post.id });
  }
  res.json({ likedByMe: !liked, likesCount: post.likes.length });
}

function getComments(req, res) {
  const users = readData("users");
  const rows = readData("comments").filter((row) => row.postId === req.post.id);
  res.json(rows.map((row) => ({
    ...row,
    author: userCard(users.find((user) => user.id === row.authorId)),
  })));
}

function addComment(req, res) {
  const content = text(req.body?.text);
  if (!content || content.length > 1000) {
    return res.status(400).json({ message: "Введите комментарий от 1 до 1000 символов" });
  }
  const rows = readData("comments");
  const comment = {
    id: nextId(rows),
    postId: req.post.id,
    authorId: req.userId,
    text: content,
    createdAt: new Date().toISOString(),
  };
  rows.push(comment);
  writeData("comments", rows);
  createNotification({
    userId: req.post.authorId,
    type: "comment",
    fromUserId: req.userId,
    postId: req.post.id,
  });
  res.status(201).json({ ...comment, author: userCard(req.user) });
}

module.exports = {
  getPosts,
  createPost: save,
  findPost,
  checkAuthor,
  updatePost: save,
  deletePost,
  toggleLike,
  getComments,
  addComment,
};
