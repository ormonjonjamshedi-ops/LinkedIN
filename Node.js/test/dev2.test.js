const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

// Санҷиш ба файлҳои корбар даст намерасонад.
const folder = fs.mkdtempSync(path.join(os.tmpdir(), "skilllink-test-"));
process.env.DATA_DIR = folder;
const app = require("../index");
const { readData, prepareData } = require("../src/utils/db");
const server = app.listen(0, "127.0.0.1");
let first, second, third, fourth;

async function request(token, method, route, status, data) {
  const url = "http://127.0.0.1:" + server.address().port + "/api" + route;
  const result = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(data),
  });
  assert.equal(result.status, status, method + " " + route);
  if (status === 204) return;
  const body = await result.json();
  assert.ok(!JSON.stringify(body).includes("passwordHash"));
  return body;
}

async function login(id) {
  const body = await request("", "POST", "/auth/login", 200, {
    email: "demo" + id + "@example.org",
    password: "Training" + id + "Demo",
  });
  return body.token;
}

before(async () => {
  if (!server.listening) await require("node:events").once(server, "listening");
  first = await login(1);
  second = await login(2);
  third = await login(3);
  fourth = await login(4);
});

after(() => {
  server.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

test("Dev 2 · только с токеном, новые посты сверху, автор берётся из JWT", async () => {
  for (const path of ["/posts", "/notifications", "/conversations"]) {
    await request("", "GET", path, 401);
  }
  assert.equal((await request(first, "GET", "/posts", 200)).length, 10);
  await request(first, "POST", "/posts", 400, { text: " " });
  await request(first, "POST", "/posts", 400, { text: "test", imageUrl: "javascript:alert(1)" });
  await request(first, "POST", "/posts", 400, { text: "test", imageUrl: [] });
  await request(first, "GET", "/posts/999/comments", 404);
  const post = await request(first, "POST", "/posts", 201, {
    text: " Test ", imageUrl: "https://example.org/a.jpg", authorId: 4,
  });
  assert.equal(post.author.id, 1);
  assert.equal(post.text, "Test");
  assert.equal((await request(second, "GET", "/posts", 200))[0].id, post.id);
  const path = "/posts/" + post.id;
  await request(second, "PUT", path, 403, { text: "No" });
  await request(second, "DELETE", path, 403);
  const edit = await request(first, "PUT", path, 200, { text: "Edited" });
  assert.equal(edit.text, "Edited");
  assert.equal(edit.imageUrl, post.imageUrl);
});

test("Dev 2 · лайки, комментарии, отсутствие уведомлений себе и удаление", async () => {
  const post = await request(first, "POST", "/posts", 201, { text: "Post" });
  const path = "/posts/" + post.id;
  const notices = async () => (await request(first, "GET", "/notifications", 200))
    .items.filter((item) => item.postId === post.id);
  await request(first, "POST", path + "/like", 200);
  assert.equal((await notices()).length, 0);
  const like = await request(second, "POST", path + "/like", 200);
  assert.deepEqual(like, { likesCount: 2, likedByMe: true });
  const unlike = await request(second, "POST", path + "/like", 200);
  assert.deepEqual(unlike, { likesCount: 1, likedByMe: false });
  await request(second, "POST", path + "/comments", 400, { text: " " });
  await request(second, "POST", path + "/comments", 201, { text: "Hi", authorId: 3 });
  const comments = await request(first, "GET", path + "/comments", 200);
  assert.equal(comments[0].author.id, 2);
  assert.deepEqual((await notices()).map((item) => item.type), ["comment", "like"]);
  prepareData();
  assert.equal((await request(first, "GET", "/posts", 200))[0].commentsCount, 1);
  await request(first, "DELETE", path, 204);
  assert.equal((await notices()).length, 0);
  assert.ok(!readData("comments").some((row) => row.postId === post.id));
});

test("Dev 2 · заявки, принятие и прочтение только своих уведомлений", async () => {
  const link = await request(third, "POST", "/connections/4", 201);
  const incoming = await request(fourth, "GET", "/notifications", 200);
  assert.equal(incoming.items[0].type, "request");
  assert.equal(incoming.items[0].fromUser.id, 3);
  await request(fourth, "PUT", "/connections/" + link.id + "/accept", 200);
  await request(fourth, "PUT", "/notifications/read-all", 204);
  assert.equal((await request(fourth, "GET", "/notifications", 200)).unreadCount, 0);
  const accepted = await request(third, "GET", "/notifications", 200);
  assert.equal(accepted.items[0].type, "accepted");
  assert.equal(accepted.unreadCount, 1);
});

test("Dev 2 · отметка прочтения не затрагивает новые сообщения и чужие диалоги", async () => {
  const path = "/conversations/2/messages/read";
  await request(third, "PUT", path, 403, { lastId: 2 });
  await request(first, "PUT", path, 400, { lastId: "oops" });
  const msg = await request(second, "POST", "/conversations/1/messages", 201, { text: "New" });
  await request(first, "PUT", path, 204, { lastId: 2 });
  assert.equal((await request(first, "GET", "/conversations", 200))[0].unreadCount, 1);
  await request(first, "PUT", path, 204, { lastId: msg.id });
  assert.equal((await request(first, "GET", "/conversations", 200))[0].unreadCount, 0);
});

test("Post length validation", async () => {
  await request(first, "POST", "/posts", 400, {text: "x".repeat(3001)});
  const post = await request(first, "POST", "/posts", 201, {text: "x".repeat(3000)});
  await request(first, "DELETE", "/posts/" + post.id, 204);
});

test("Chat message validation", async () => {
  const url = "/conversations/2/messages";
  await request(first, "POST", url, 400, {text: " "});
  await request(first, "POST", url, 400, {text: "x".repeat(2001)});
  const msg = await request(first, "POST", url, 201, {text: " Hello "});
  assert.equal(msg.text, "Hello");
});

test("Notification privacy", async () => {
  const post = await request(first, "POST", "/posts", 201, {text: "Privacy test"});
  const url = "/posts/" + post.id;
  await request(second, "POST", url + "/like", 200);
  await request(second, "PUT", "/notifications/read-all", 204);
  const own = await request(first, "GET", "/notifications", 200);
  assert.equal(own.items.find(n => n.postId === post.id).read, false);
  await request(first, "DELETE", url, 204);
});
