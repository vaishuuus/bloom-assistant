const request = require("supertest");
const app = require("../app");
const User = require("../models/User");
const { connect, clearDB, disconnect, makeUser, auth } = require("./helpers");

beforeAll(connect);
afterEach(clearDB);
afterAll(disconnect);

const valid = { name: "Asha", email: "asha@example.com", password: "secret123" };

describe("POST /api/auth/register", () => {
  test("creates a user and returns a token", async () => {
    const res = await request(app).post("/api/auth/register").send(valid);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.role).toBe("customer");
    expect(res.body.password).toBeUndefined();
  });

  test("stores the password hashed, not as plain text", async () => {
    await request(app).post("/api/auth/register").send(valid);
    const saved = await User.findOne({ email: valid.email }).select("+password");
    expect(saved.password).not.toBe(valid.password);
    expect(saved.password.startsWith("$2")).toBe(true);
  });

  test("ignores a role sent by the client (no self-promotion to admin)", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...valid, role: "admin" });
    expect(res.status).toBe(201);
    expect(res.body.role).toBe("customer");
  });

  test("rejects a duplicate email", async () => {
    await request(app).post("/api/auth/register").send(valid);
    const res = await request(app).post("/api/auth/register").send(valid);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already registered/i);
  });

  test("rejects a short password", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...valid, password: "123" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/at least 6/i);
  });

  test("rejects an invalid email", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...valid, email: "not-an-email" });
    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  test("logs in with correct details", async () => {
    await request(app).post("/api/auth/register").send(valid);
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: valid.email, password: valid.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test("rejects a wrong password", async () => {
    await request(app).post("/api/auth/register").send(valid);
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: valid.email, password: "wrongpass" });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
  });

  test("rejects an unknown email with the same message", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "secret123" });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
  });
});

describe("GET /api/auth/me", () => {
  test("rejects a request with no token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  test("rejects an invalid token", async () => {
    const res = await request(app).get("/api/auth/me").set(auth("garbage"));
    expect(res.status).toBe(401);
  });

  test("returns the user (without a password) for a valid token", async () => {
    const user = await makeUser("customer");
    const res = await request(app).get("/api/auth/me").set(auth(user.token));
    expect(res.status).toBe(200);
    expect(res.body.email).toBe(user.email);
    expect(res.body.password).toBeUndefined();
  });
});