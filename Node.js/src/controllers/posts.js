const { readData, writeData } = require("../utils/db");
const { nextId, isText, validUrl, card } = require("../utils/career");
const createNotification = require("../utils/createNotification");

function postCard(post, userId, users = readData("users"), comments = readData("comments")) {
    const { likes, ...fields } = post;
    return {
        ...fields,
        author: card(users.find((user) => user.id === post.authorId)),
        likesCount: likes.length,
        likedByMe: likes.includes(userId),
        commentsCount: comments.filter((comment) => comment.postId === post.id).length
    };
}

function list(req, res) {
    const users = readData("users");
    const comments = readData("comments");
    const posts = readData("posts").sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
    res.json(posts.map((post) => postCard(post, req.userId, users, comments)));
}

function findPost(req, res, next) {
    req.posts = readData("posts");
    req.post = req.posts.find((post) => post.id === Number(req.params.id));
    if (!req.post) return res.status(404).json({ message: "Публикация не найдена" });
    next();
}

function ownerOnly(req, res, next) {
    if (req.post.authorId !== req.userId) return res.status(403).json({ message: "Это чужая публикация" });
    next();
}

function save(req, res) {
    const { text, imageUrl = req.post?.imageUrl || "" } = req.body || {};
    if (!isText(text, 3000)) return res.status(400).json({ message: "Введите текст до 3000 символов" });
    if (imageUrl !== "" && !validUrl(imageUrl)) {
        return res.status(400).json({ message: "Укажите ссылку на изображение через http или https" });
    }
    const posts = req.posts || readData("posts");
    const now = new Date().toISOString();
    const post = req.post || { id: nextId(posts), authorId: req.userId, likes: [], createdAt: now };
    post.text = text.trim();
    post.imageUrl = imageUrl.trim();
    post.updatedAt = now;
    if (!req.post) posts.push(post);
    writeData("posts", posts);
    res.status(req.post ? 200 : 201).json(postCard(post, req.userId));
}

function remove(req, res) {
    const id = req.post.id;
    writeData("posts", req.posts.filter((post) => post.id !== id));
    writeData("comments", readData("comments").filter((row) => row.postId !== id));
    writeData("notifications", readData("notifications").filter((row) => row.postId !== id));
    res.sendStatus(204);
}

function like(req, res) {
    const post = req.post;
    const alreadyLiked = post.likes.includes(req.userId);
    if (alreadyLiked) post.likes = post.likes.filter((id) => id !== req.userId);
    else post.likes.push(req.userId);
    writeData("posts", req.posts);
    if (!alreadyLiked) {
        createNotification({ userId: post.authorId, type: "like", fromUserId: req.userId, postId: post.id });
    }
    res.json(postCard(post, req.userId));
}

function comments(req, res) {
    const users = readData("users");
    const rows = readData("comments").filter((row) => row.postId === req.post.id);
    res.json(rows.map((row) => ({ ...row, author: card(users.find((user) => user.id === row.authorId)) })));
}

function addComment(req, res) {
    const text = req.body?.text;
    if (!isText(text, 1000)) return res.status(400).json({ message: "Введите комментарий до 1000 символов" });
    const rows = readData("comments");
    const comment = {
        id: nextId(rows), postId: req.post.id, authorId: req.userId,
        text: text.trim(), createdAt: new Date().toISOString()
    };
    rows.push(comment);
    writeData("comments", rows);
    createNotification({ userId: req.post.authorId, type: "comment", fromUserId: req.userId, postId: req.post.id });
    res.status(201).json({ ...comment, author: card(req.user) });
}

module.exports = { list, findPost, ownerOnly, save, remove, like, comments, addComment };
