const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

// Санҷиш ба файлҳои корбар даст намерасонад.
const folder = fs.mkdtempSync(path.join(os.tmpdir(), "skilllink-test-"));
process.env.DATA_DIR = folder;
const app = require("../index");
const { readData, prepareData } = require("../src/utils/db");
const canMessage = require("../src/utils/canMessage");
const createNotification = require("../src/utils/createNotification");
const server = app.listen(0, "127.0.0.1");
let first, second, third;

async function request(token, method, route, status, data) {
  const url = "http://127.0.0.1:" + server.address().port + "/api" + route;
  const result = await fetch(url, {
    method,
    headers: {
      ...(!(data instanceof FormData) && { "Content-Type": "application/json" }),
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: data instanceof FormData ? data : JSON.stringify(data),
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
});

after(() => {
  server.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

test("Authentication and session", async () => {
  await request("", "GET", "/users/1", 401);
  await request("invalid", "GET", "/jobs", 401);
  const data = {
    email: "test@example.org",
    password: "example",
    firstName: "A",
    lastName: "B",
    headline: "Dev",
  };
  const login = await request("", "POST", "/auth/register", 201, data);
  const me = await request(login.token, "GET", "/auth/me", 200);
  assert.deepEqual(me, login.user);
  assert.ok(Number.isSafeInteger(me.id));
  assert.equal(me.email, data.email);
  const stored = readData("users").find((row) => row.id === me.id);
  assert.equal(stored.password, undefined);
  assert.ok(await bcrypt.compare(data.password, stored.passwordHash));
  const duplicate = await request("", "POST", "/auth/register", 400, {
    ...data,
    email: " TEST@example.org ",
  });
  assert.equal(duplicate.field, "email");
});

test("Registration reports the invalid field and login rejects a wrong password", async () => {
  const data = {
    firstName: "A",
    lastName: "B",
    headline: "Dev",
    email: "demo1@example.org",
    password: "example",
  };
  for (const field of Object.keys(data)) {
    const error = await request("", "POST", "/auth/register", 400, { ...data, [field]: " " });
    assert.equal(error.field, field);
  }
  await request("", "POST", "/auth/login", 401, { email: data.email, password: "incorrect" });
});

test("The current user requires a valid session and an existing account", async () => {
  const expired = jwt.sign({ id: 1 }, process.env.JWT_SECRET, { expiresIn: -10 });
  const unknown = jwt.sign({ id: 999 }, process.env.JWT_SECRET);
  for (const token of ["", "invalid", expired, unknown]) {
    await request(token, "GET", "/auth/me", 401);
  }
  const me = await request(first, "GET", "/auth/me", 200);
  assert.equal(me.id, 1);
});

test("canMessage allows confirmed connections in both directions only", () => {
  assert.equal(canMessage(1, 2), true);
  assert.equal(canMessage(2, 1), true);
  assert.equal(canMessage(1, 1), false);
  assert.equal(canMessage(1, 3), false);
  assert.equal(canMessage(3, 1), false);
  assert.equal(canMessage(1, 4), false);
});

test("createNotification ignores self and saves an unread request for the recipient", () => {
  const before = readData("notifications");
  createNotification({ userId: 1, fromUserId: 1, type: "request" });
  assert.deepEqual(readData("notifications"), before);
  createNotification({ userId: 4, fromUserId: 1, type: "request" });
  const [notice, ...previous] = readData("notifications");
  assert.deepEqual(previous, before);
  assert.ok(!before.some((row) => row.id === notice.id));
  assert.equal(notice.userId, 4);
  assert.equal(notice.fromUserId, 1);
  assert.equal(notice.type, "request");
  assert.equal(notice.read, false);
});

test("Profile, search and private fields", async () => {
  const users = await request(first, "GET", "/users/search?q=desIGNer", 200);
  assert.ok(users.some((row) => row.id === 2));
  assert.equal(users[0].email, undefined);
  const suggestions = await request(first, "GET", "/users/suggestions", 200);
  assert.ok(suggestions.every((user) => user.id > 3));
  await request(first, "GET", "/users/999", 404);
  await request(first, "PUT", "/users/me", 400, { avatarUrl: "javascript:bad" });
  const updated = await request(first, "PUT", "/users/me", 200, { id: 2, firstName: "Ормон" });
  assert.equal(updated.id, 1);
  const view = await request(second, "GET", "/users/1", 200);
  assert.equal(view.firstName, "Ормон");
  assert.equal(view.email, undefined);
  assert.equal(view.connectionsCount, 1);
});

test("Experience and unique skills", async () => {
  const work = { position: "Dev", company: "A", startDate: "2026-02" };
  const path = "/users/me/experience";
  await request(first, "POST", path, 400, { ...work, endDate: "2026-01" });
  const exp = await request(first, "POST", path, 201, work);
  await request(first, "PUT", path + "/" + exp.id, 200, { ...work, company: "B" });
  await request(first, "DELETE", path + "/" + exp.id, 204);
  await request(first, "POST", "/users/me/skills", 201, { skill: "CSS" });
  await request(first, "POST", "/users/me/skills", 400, { skill: " css " });
  await request(first, "DELETE", "/users/me/skills", 200, { skill: "CSS" });
});

test("Education edits update only the selected entry in the owner's profile", async () => {
  const path = "/users/me/education";
  const original = (await request(first, "GET", "/users/1", 200)).education;
  const school = { school: "B", specialty: "IT", startYear: 2024, endYear: 2024 };
  await request(first, "POST", path, 400, { ...school, startYear: 2030 });
  const item = await request(first, "POST", path, 201, school);
  const url = path + "/" + item.id;
  await request(first, "POST", path, 400, { ...school, school: " b ", specialty: "it" });
  await request(first, "PUT", url, 200, school);
  const other = await request(first, "POST", path, 201, { ...school, endYear: 2025 });
  await request(first, "PUT", path + "/" + other.id, 400, school);
  await request(first, "DELETE", path + "/" + other.id, 204);
  const edit = { school: "C", specialty: "Design", startYear: "2025", endYear: "2026" };
  await request(second, "PUT", url, 404, edit);
  await request(first, "PUT", url, 400, { ...edit, endYear: "2023" });
  await request(first, "PUT", url, 400, { ...edit, school: " " });
  assert.deepEqual((await request(first, "GET", "/users/1", 200)).education, [...original, item]);
  const updated = await request(first, "PUT", url, 200, { ...edit, id: 999 });
  assert.deepEqual(updated, { id: item.id, school: "C", specialty: "Design", startYear: 2025, endYear: 2026 });
  assert.deepEqual((await request(second, "GET", "/users/1", 200)).education, [...original, updated]);
  await request(first, "DELETE", url, 204);
  await request(first, "PUT", url, 404, edit);
});

test("Only participants can change a connection and only the recipient can accept", async () => {
  await request(first, "POST", "/connections/1", 400);
  await request(first, "POST", "/connections/3", 400);
  await request(third, "PUT", "/connections/2/accept", 403);
  await request(third, "DELETE", "/connections/1", 403);
  const incoming = await request(first, "GET", "/connections/requests", 200);
  assert.equal(incoming[0].id, 3);
  await request(first, "PUT", "/connections/2/decline", 200);
  const link = await request(first, "POST", "/connections/3", 201);
  await request(third, "PUT", "/connections/" + link.id + "/accept", 200);
  assert.equal((await request(first, "GET", "/connections", 200)).length, 2);
  assert.equal(readData("notifications")[0].type, "accepted");
  await request(first, "DELETE", "/connections/" + link.id, 204);
});

test("Profile counts and contact lists include only confirmed contacts on both sides", async () => {
  const fourth = await login(4);
  async function checkContacts(token, id, expectedIds) {
    const profile = await request(token, "GET", "/users/" + id, 200);
    const contacts = await request(token, "GET", "/connections", 200);
    assert.equal(profile.connectionsCount, expectedIds.length);
    assert.deepEqual(contacts.map((person) => person.id), expectedIds);
  }

  const link = await request(first, "POST", "/connections/4", 201);
  await checkContacts(first, 1, [2]);
  await checkContacts(fourth, 4, []);
  assert.equal((await request(first, "GET", "/users/4", 200)).connection.status, "pending");

  await request(fourth, "PUT", "/connections/" + link.id + "/accept", 200);
  await checkContacts(first, 1, [2, 4]);
  await checkContacts(fourth, 4, [1]);
  const other = await request(first, "GET", "/users/4", 200);
  assert.equal(other.connection.status, "accepted");
  assert.equal(other.connection.id, link.id);
  assert.notEqual(other.id, link.id);

  await request(fourth, "DELETE", "/connections/" + link.id, 204);
  await checkContacts(first, 1, [2]);
  await checkContacts(fourth, 4, []);
  assert.equal((await request(first, "GET", "/users/4", 200)).connection, null);
});

test("Chat checks both directions, ignores a forged sender and isolates each conversation", async () => {
  const send = { text: "  Салом!  ", senderId: 3, receiverId: 4 };
  await request("", "GET", "/conversations", 401);
  await request(first, "POST", "/conversations/1/messages", 403, send);
  await request(first, "POST", "/conversations/2/messages", 400, { text: " " });
  await request(first, "POST", "/conversations/2/messages", 400, { text: "x".repeat(2001) });
  const message = await request(first, "POST", "/conversations/2/messages", 201, send);
  assert.equal(message.senderId, 1);
  assert.equal(message.receiverId, 2);
  assert.equal(message.text, "Салом!");
  const reply = await request(second, "POST", "/conversations/1/messages", 201, { text: "Hi!" });
  const history = await request(first, "GET", "/conversations/2/messages", 200);
  assert.deepEqual(history.slice(-2), [message, reply]);
  assert.deepEqual(await request(second, "GET", "/conversations/1/messages", 200), history);
  const list = await request(first, "GET", "/conversations", 200);
  assert.equal(list[0].id, 2);
  assert.deepEqual(list[0].lastMessage, reply);
  assert.equal(list[0].email, undefined);

  const fourth = await login(4);
  const link = await request(first, "POST", "/connections/4", 201);
  await request(fourth, "GET", "/conversations/1/messages", 403);
  await request(first, "POST", "/conversations/4/messages", 403, send);
  await request(fourth, "PUT", "/connections/" + link.id + "/accept", 200);
  assert.deepEqual(await request(fourth, "GET", "/conversations/1/messages", 200), []);
  const direct = await request(first, "POST", "/conversations/4/messages", 201, send);
  prepareData();
  assert.deepEqual(await request(fourth, "GET", "/conversations/1/messages", 200), [direct]);
  assert.deepEqual(await request(second, "GET", "/conversations/1/messages", 200), history);
  await request(first, "DELETE", "/connections/" + link.id, 204);
  await request(first, "GET", "/conversations/4/messages", 403);
  await request(fourth, "POST", "/conversations/1/messages", 403, send);
  assert.deepEqual(await request(fourth, "GET", "/conversations", 200), []);
});

test("Applications survive restart and stay private", async () => {
  assert.equal((await request(first, "GET", "/jobs", 200)).length, 8);
  const data = { coverLetter: "Hello", cvUrl: "https://example.org/cv.pdf" };
  await request(first, "POST", "/jobs/1/apply", 400, { ...data, cvUrl: "file:///invalid" });
  await request(first, "POST", "/jobs/1/apply", 201, data);
  prepareData();
  await request(first, "POST", "/jobs/1/apply", 400, data);
  assert.equal((await request(first, "GET", "/jobs/1", 200)).appliedByMe, true);
  assert.equal((await request(second, "GET", "/jobs/1", 200)).appliedByMe, false);
});

// Бонусҳо дар ҳамон нусхаи муваққатии маълумот санҷида мешаванд.
test("Bookmarks and saved jobs stay private, persist and can be removed", async () => {
  for (const path of ["/posts/1/bookmark", "/jobs/1/save"]) {
    await request("", "PUT", path, 401);
    await request(first, "PUT", path, 200, { userId: 2 });
    await request(first, "PUT", path, 200);
  }
  prepareData();
  const post = async (token) => (await request(token, "GET", "/posts", 200)).find((p) => p.id === 1);
  assert.equal((await post(first)).bookmarkedByMe, true);
  assert.equal((await post(second)).bookmarkedByMe, false);
  assert.equal((await post(second)).bookmarks, undefined);
  assert.equal(readData("posts").find((p) => p.id === 1).bookmarks.length, 1);
  const jobs = await request(first, "GET", "/jobs", 200);
  assert.deepEqual(jobs.filter((job) => job.savedByMe).map((job) => job.id), [1]);
  const otherJob = await request(second, "GET", "/jobs/1", 200);
  assert.equal(otherJob.savedByMe, false);
  assert.equal(otherJob.savedBy, undefined);
  await request(first, "DELETE", "/jobs/1/save", 200);
  await request(first, "DELETE", "/posts/1/bookmark", 200);
  assert.equal((await post(first)).bookmarkedByMe, false);
  assert.equal((await request(first, "GET", "/jobs/1", 200)).savedByMe, false);
  await request(first, "PUT", "/jobs/999/save", 404);
  await request(first, "PUT", "/posts/999/bookmark", 404);
});

test("Reposts show the original content, allow undo and disappear with the original", async () => {
  const original = await request(first, "POST", "/posts", 201, { text: "Test repost" });
  const path = "/posts/" + original.id;
  await request("", "PUT", path + "/repost", 401);
  await request(second, "PUT", path + "/repost", 200, { userId: 3 });
  await request(second, "PUT", path + "/repost", 200);
  await request(second, "PUT", path, 403, { text: "invalid" });
  await request(first, "PUT", path, 200, { text: "Edited ShareExample" });
  await request(third, "POST", path + "/like", 200);
  await request(third, "POST", path + "/comments", 201, { text: "Hello" });
  const feed = async () => (await request(third, "GET", "/posts", 200)).filter((p) => p.id === original.id);
  const entries = await feed();
  assert.equal(entries.length, 2);
  const shared = entries.find((post) => post.sharedBy);
  assert.equal(shared.sharedBy.id, 2);
  assert.equal(shared.sharedBy.email, undefined);
  assert.equal(shared.author.id, 1);
  assert.equal(shared.text, "Edited ShareExample");
  assert.equal(shared.likesCount, 1);
  assert.equal(shared.commentsCount, 1);
  assert.equal(shared.repostsCount, 1);
  assert.equal(shared.repostedByMe, false);
  const found = await request(second, "GET", "/posts?q=shareEXAMPLE", 200);
  assert.equal(found.length, 1);
  assert.equal(found[0].repostedByMe, true);
  assert.equal(found[0].sharedBy, undefined);
  await request(second, "DELETE", path + "/repost", 200);
  assert.equal((await feed()).length, 1);
  await request(second, "PUT", path + "/repost", 200);
  await request(first, "DELETE", path, 204);
  assert.deepEqual(await feed(), []);
  await request(second, "PUT", path + "/repost", 404);
});

test("Follow does not create a connection or grant access to a conversation", async () => {
  const before = readData("connections");
  await request(first, "PUT", "/users/1/follow", 400);
  await request(first, "PUT", "/users/999/follow", 404);
  await request(first, "PUT", "/users/4/follow", 204);
  await request(first, "PUT", "/users/4/follow", 204);
  const profile = await request(first, "GET", "/users/4", 200);
  assert.equal(profile.followedByMe, true);
  assert.equal(profile.followersCount, 1);
  assert.equal((await request(second, "GET", "/users/4", 200)).followedByMe, false);
  const feed = await request(first, "GET", "/posts", 200);
  assert.ok(feed.some((post) => post.author.id === 4 && post.following));
  assert.deepEqual(readData("connections"), before);
  assert.equal(canMessage(1, 4), false);
  await request(first, "DELETE", "/users/4/follow", 204);
  assert.equal((await request(first, "GET", "/users/4", 200)).followersCount, 0);
});

test("Endorse only real skills of others and clear endorsements when the skill is deleted", async () => {
  const data = { skill: "Figma" };
  const path = "/users/2/endorse";
  await request(second, "PUT", path, 400, data);
  await request(first, "PUT", path, 404, { skill: "Unknown" });
  await request(first, "PUT", path, 204, data);
  await request(first, "PUT", path, 204, data);
  await request(third, "PUT", path, 204, data);
  async function skill(token) {
    const profile = await request(token, "GET", "/users/2", 200);
    return profile.endorsements.find((item) => item.skill === data.skill);
  }
  assert.equal((await skill(second)).count, 2);
  assert.equal((await skill(first)).endorsedByMe, true);
  await request(first, "DELETE", path, 204, data);
  assert.equal((await skill(first)).count, 1);
  assert.equal((await skill(first)).endorsedByMe, false);
  await request(second, "DELETE", "/users/me/skills", 200, data);
  await request(second, "POST", "/users/me/skills", 201, data);
  assert.equal((await skill(third)).count, 0);
});

// Акси хурди намунавӣ барои санҷиши FormData.
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aZ0AAAAASUVORK5CYII=",
  "base64",
);
function photo() {
  return new File([png], "photo.png", { type: "image/png" });
}

async function getImage(url, token = first) {
  return fetch("http://127.0.0.1:" + server.address().port + "/api" + url, {
    headers: token ? { Authorization: "Bearer " + token } : {},
  });
}

test("Profile photos persist across text edits and are removed only when requested", async () => {
  const form = new FormData();
  form.set("avatarUrl", photo());
  form.set("coverUrl", photo());
  await request("", "PUT", "/users/me", 401, form);
  const result = await request(first, "PUT", "/users/me", 200, form);
  assert.notEqual(result.coverUrl, result.avatarUrl);
  prepareData();
  assert.equal((await getImage(result.avatarUrl, "")).status, 401);
  const image = await getImage(result.avatarUrl, second);
  assert.equal(image.status, 200);
  assert.equal(image.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);
  const edit = new FormData();
  edit.set("about", "Салом!");
  edit.set("avatarUrl", new File([], ""));
  await request(first, "PUT", "/users/me", 200, edit);
  const profile = await request(second, "GET", "/users/1", 200);
  assert.equal(profile.about, "Салом!");
  assert.equal(profile.avatarUrl, result.avatarUrl);
  assert.equal(profile.coverUrl, result.coverUrl);
  edit.set("remove_avatarUrl", "1");
  edit.set("coverUrl", photo());
  const changed = await request(first, "PUT", "/users/me", 200, edit);
  assert.equal(changed.avatarUrl, "");
  assert.notEqual(changed.coverUrl, result.coverUrl);
  assert.equal((await getImage(changed.coverUrl)).status, 200);
  assert.notEqual((await getImage(result.avatarUrl)).status, 200);
  assert.notEqual((await getImage(result.coverUrl)).status, 200);
});

test("Post images can be uploaded, replaced and removed by the post author", async () => {
  const form = new FormData();
  form.set("text", "With a photo");
  form.set("imageUrl", photo());
  const post = await request(first, "POST", "/posts", 201, form);
  const route = "/posts/" + post.id;
  assert.equal((await getImage(post.imageUrl)).status, 200);
  await request(second, "PUT", route, 403, form);
  form.set("text", "Edited");
  form.set("imageUrl", new File([], ""));
  assert.equal((await request(first, "PUT", route, 200, form)).imageUrl, post.imageUrl);
  form.set("imageUrl", photo());
  const updated = await request(first, "PUT", route, 200, form);
  assert.notEqual(updated.imageUrl, post.imageUrl);
  assert.notEqual((await getImage(post.imageUrl)).status, 200);
  form.delete("imageUrl");
  form.set("remove_imageUrl", "1");
  assert.equal((await request(first, "PUT", route, 200, form)).imageUrl, "");
  assert.notEqual((await getImage(updated.imageUrl)).status, 200);
  form.delete("remove_imageUrl");
  form.set("imageUrl", photo());
  const last = await request(first, "PUT", route, 200, form);
  await request(first, "DELETE", route, 204);
  assert.notEqual((await getImage(last.imageUrl)).status, 200);
});

test("Deleting a post never redirects the old link to a new post", async () => {
  const old = await request(first, "POST", "/posts", 201, { text: "Old" });
  await request(first, "DELETE", "/posts/" + old.id, 204);
  prepareData();
  const fresh = await request(first, "POST", "/posts", 201, { text: "New" });
  assert.ok(fresh.id > old.id);
  const missing = await request(first, "GET", "/posts?limit=5&post=" + old.id, 200);
  assert.deepEqual(missing.items, []);
  await request(first, "DELETE", "/posts/" + fresh.id, 204);
});

test("Feed filters run before pagination and retain sharing and privacy rules", async () => {
  const all = await request(first, "GET", "/posts", 200);
  const one = await request(first, "GET", "/posts?limit=5", 200);
  const two = await request(first, "GET", "/posts?limit=5&offset=5", 200);
  assert.equal(one.total, all.length);
  assert.deepEqual([...one.items, ...two.items], all.slice(0, 10));
  for (const query of ["limit=0", "limit=100", "limit=1&offset=-1"]) {
    await request(first, "GET", "/posts?" + query, 400);
  }
  const post = await request(second, "POST", "/posts", 201, { text: "PageTest" });
  const path = "/posts/" + post.id;
  await request(first, "PUT", path + "/bookmark", 200);
  await request(first, "PUT", path + "/repost", 200);
  const page = (tab, user = first) => request(user, "GET", "/posts?limit=5&tab=" + tab, 200);
  const mine = await page("myPosts");
  assert.equal(mine.published, mine.total);
  assert.equal(mine.items[0].sharedBy.id, 1);
  assert.equal((await page("bookmarks")).items[0].id, post.id);
  assert.ok(!(await page("bookmarks", second)).items.some((item) => item.id === post.id));
  assert.equal((await page("search&q=pagetest")).total, 1);
  assert.equal((await page("allPosts&post=" + post.id)).total, 1);
  const popular = await page("popular");
  assert.ok(popular.items.every((item, index, list) =>
    !item.sharedBy && (!index || item.likesCount <= list[index - 1].likesCount)));
  await request(first, "PUT", "/users/2/follow", 204);
  assert.ok((await page("following")).items.every((item) => item.following));
  await request(first, "DELETE", "/users/2/follow", 204);
  await request(second, "DELETE", path, 204);
});

test("Reject invalid and oversized photos before writing files", async () => {
  const directory = path.join(folder, "uploads");
  const files = () => fs.existsSync(directory) ? fs.readdirSync(directory) : [];
  const before = files();
  const form = new FormData();
  form.set("avatarUrl", photo());
  form.set("coverUrl", new File(["not a photo"], "bad.png", { type: "image/png" }));
  await request(first, "PUT", "/users/me", 400, form);
  form.set("coverUrl", new File([Buffer.alloc(5 * 1024 * 1024 + 1)], "large.jpg", { type: "image/jpeg" }));
  await request(first, "PUT", "/users/me", 413, form);
  const emptyPost = new FormData();
  emptyPost.set("imageUrl", photo());
  await request(first, "POST", "/posts", 400, emptyPost);
  assert.deepEqual(files(), before);
});

test("Repeated failed sign-ins have a retry delay", async () => {
  const invalid = { email: "missing@example.org", password: "incorrect" };
  for (let i = 0; i < 10; i++) await request("", "POST", "/auth/login", 401, invalid);
  await request("", "POST", "/auth/login", 429, invalid);
});
