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
    headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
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
