const { readData, writeData, nextId } = require("../utils/db");
const { text, validUrl, userCard } = require("../utils/fields");
const { saveImages, removeImage } = require("../utils/images");
const { contactsFor } = require("../utils/contacts");
const createNotification = require("../utils/createNotification");

function postCard(post, userId, users, commentsCount) {
  const { likes, bookmarks = [], reposts = [], ...fields } = post;
  const author = users.find((user) => user.id === post.authorId);
  return {
    ...fields,
    author: userCard(author),
    bookmarkedByMe: bookmarks.includes(userId),
    repostedByMe: reposts.some((item) => item.userId === userId),
    repostsCount: reposts.length,
    likesCount: likes.length,
    likedByMe: likes.includes(userId),
    commentsCount,
  };
}

function getPosts(req, res) {
  const { tab, post: postId, limit, offset = 0 } = req.query;
  const query = text(req.query.q).toLowerCase();
  const users = readData("users");
  const follows = readData("follows").filter((row) => row.userId === req.userId);
  const following = new Set(follows.map((row) => row.targetId));
  const contacts = tab === "myNetwork" ? contactsFor(req.userId).map((user) => user.id) : [];
  const feed = [];
  let published = 0;

  for (const post of readData("posts")) {
    if (post.authorId === req.userId) published++;
    if (post.reposts?.some((row) => row.userId === req.userId)) published++;
    if (postId && post.id !== Number(postId)) continue;
    if (query && !post.text.toLowerCase().includes(query)) continue;
    if (tab === "bookmarks" && !post.bookmarks?.includes(req.userId)) continue;

    feed.push({ post, by: post.authorId, date: post.createdAt });
    if (query || postId || tab === "bookmarks" || tab === "popular") continue;
    for (const share of post.reposts || []) {
      feed.push({ post, by: share.userId, date: share.createdAt, shared: true });
    }
  }

  const visible = feed.filter(({ by }) => {
    if (tab === "myPosts") return by === req.userId;
    if (tab === "following") return following.has(by);
    if (tab === "myNetwork") return contacts.includes(by);
    return true;
  });
  visible.sort((a, b) => {
    if (tab === "popular" && a.post.likes.length !== b.post.likes.length) {
      return b.post.likes.length - a.post.likes.length;
    }
    return b.date.localeCompare(a.date) || b.post.id - a.post.id;
  });

  // Бе limit ҷавоби пешинаи API мемонад. Сайт ҳар дафъа 5 пост мегирад.
  const start = Number(offset);
  const size = Number(limit);
  if (limit !== undefined && (!Number.isInteger(size) || size < 1 || size > 50 ||
      !Number.isSafeInteger(start) || start < 0)) {
    return res.status(400).json({ message: "Проверьте параметры страницы" });
  }
  const page = limit === undefined ? visible : visible.slice(start, start + size);
  const counts = new Map();
  for (const { postId } of readData("comments")) {
    counts.set(postId, (counts.get(postId) || 0) + 1);
  }
  const items = page.map(({ post, by, date, shared }) => {
    const card = postCard(post, req.userId, users, counts.get(post.id) || 0);
    card.following = following.has(by);
    if (shared) {
      card.sharedBy = userCard(users.find((user) => user.id === by));
      card.sharedAt = date;
    }
    return card;
  });
  if (limit === undefined) return res.json(items);
  res.json({ items, total: visible.length, published });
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
  const oldImage = req.post?.imageUrl || "";
  const imageUrl = req.body?.imageUrl === undefined ? oldImage : req.body.imageUrl;
  if (!content || content.length > 3000) {
    return res.status(400).json({ message: "Введите текст от 1 до 3000 символов" });
  }
  if (
    typeof imageUrl !== "string" ||
    imageUrl.length > 2048 ||
    (imageUrl && imageUrl !== oldImage && imageUrl !== "/cover.svg" && !validUrl(imageUrl))
  ) {
    return res.status(400).json({ message: "Укажите ссылку на изображение через http или https" });
  }

  const posts = req.posts || readData("posts");
  const now = new Date().toISOString();
  const post = req.post || { id: nextId(posts), authorId: req.userId, likes: [], createdAt: now };
  post.text = content;
  post.imageUrl = imageUrl.trim();
  saveImages(post, req.images);
  post.updatedAt = now;
  if (!req.post) posts.push(post);
  writeData("posts", posts);
  if (oldImage !== post.imageUrl) removeImage(oldImage);
  const count = readData("comments").filter((row) => row.postId === post.id).length;
  res.status(req.post ? 200 : 201).json(postCard(post, req.userId, [req.user], count));
}

function deletePost(req, res) {
  const id = req.post.id;
  writeData("posts", req.posts.filter((post) => post.id !== id));
  removeImage(req.post.imageUrl);
  writeData("comments", readData("comments").filter((row) => row.postId !== id));
  writeData("notifications", readData("notifications").filter((row) => row.postId !== id));
  res.status(204).end();
}

// PUT илова мекунад, DELETE хориҷ мекунад. Дархости такрорӣ нусха намесозад.
function bookmark(req, res) {
  const ids = new Set(req.post.bookmarks || []);
  if (req.method === "PUT") ids.add(req.userId);
  else ids.delete(req.userId);
  req.post.bookmarks = [...ids];
  writeData("posts", req.posts);
  res.json({ bookmarkedByMe: ids.has(req.userId) });
}

function repost(req, res) {
  const shares = req.post.reposts || [];
  const exists = shares.some((item) => item.userId === req.userId);
  if (req.method === "DELETE") {
    req.post.reposts = shares.filter((item) => item.userId !== req.userId);
  } else if (!exists) {
    shares.push({ userId: req.userId, createdAt: new Date().toISOString() });
    req.post.reposts = shares;
  }
  writeData("posts", req.posts);
  res.json({ repostedByMe: req.method === "PUT", repostsCount: req.post.reposts.length });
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
  bookmark,
  repost,
  toggleLike,
  getComments,
  addComment,
};
