const request = require("supertest");
const app = require("../app");
const User = require("../models/User");
const Product = require("../models/Product");
const { errorHandler } = require("../middleware/errorMiddleware");
const { connect, clearDB, disconnect, makeUser, makeProduct, auth } = require("./helpers");

beforeAll(connect);
afterEach(clearDB);
afterAll(disconnect);

const address = "12 Rose Lane, Jaipur, Rajasthan";

const placeOrder = (token, product, quantity) =>
  request(app)
    .post("/api/orders")
    .set(auth(token))
    .send({ items: [{ product: product._id.toString(), quantity }], deliveryAddress: address });

describe("request handling", () => {
  test("an oversized body returns 413, not 500", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "a".repeat(200000), email: "big@example.com", password: "secret123" });
    expect(res.status).toBe(413);
  });

  test("assistant works when no body is sent at all", async () => {
    const res = await request(app).post("/api/assistant/recommend");
    expect(res.status).toBe(200);
  });

  test("unexpected errors do not leak internal details", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    const res = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json: jest.fn(),
    };
    errorHandler(new Error("connect ECONNREFUSED 10.0.0.5:27017"), {}, res, () => {});
    expect(res.statusCode).toBe(500);
    expect(res.json).toHaveBeenCalledWith({ message: "Internal server error" });
    spy.mockRestore();
  });
});

describe("query parameters", () => {
  test("repeated parameters return 400, not 500", async () => {
    const a = await request(app).get("/api/products?search=a&search=b");
    const b = await request(app).get("/api/products?color=red&color=blue");
    expect(a.status).toBe(400);
    expect(b.status).toBe(400);
  });

  test("non-numeric price filters return 400", async () => {
    const res = await request(app).get("/api/products?minPrice=abc");
    expect(res.status).toBe(400);
  });

  test("a negative limit is treated as at least 1", async () => {
    await makeProduct({ name: "A" });
    await makeProduct({ name: "B" });
    const res = await request(app).get("/api/products?limit=-5");
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBeLessThanOrEqual(1);
  });
});

describe("auth edge cases", () => {
  test("a token belonging to a deleted user is rejected", async () => {
    const user = await makeUser("customer");
    await User.deleteOne({ email: user.email });
    const res = await request(app).get("/api/auth/me").set(auth(user.token));
    expect(res.status).toBe(401);
  });

  test("login ignores the letter case of the email", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ name: "Asha", email: "asha@example.com", password: "secret123" });
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ASHA@Example.com", password: "secret123" });
    expect(res.status).toBe(200);
  });

  test("two simultaneous registrations with one email create one account", async () => {
    const body = { name: "Race", email: "race@example.com", password: "secret123" };
    const results = await Promise.all([
      request(app).post("/api/auth/register").send(body),
      request(app).post("/api/auth/register").send(body),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
    expect(await User.countDocuments({ email: "race@example.com" })).toBe(1);
  });
});

describe("concurrency", () => {
  test("two customers racing for the last bouquet: exactly one wins", async () => {
    const a = await makeUser("customer");
    const b = await makeUser("customer");
    const last = await makeProduct({ stock: 1 });
    const results = await Promise.all([placeOrder(a.token, last, 1), placeOrder(b.token, last, 1)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
    expect((await Product.findById(last._id)).stock).toBe(0);
  });

  test("cancelling the same order twice at once restores stock only once", async () => {
    const customer = await makeUser("customer");
    const rose = await makeProduct({ stock: 10 });
    const created = await placeOrder(customer.token, rose, 2);
    const cancel = () =>
      request(app).put(`/api/orders/${created.body._id}/cancel`).set(auth(customer.token));

    const results = await Promise.all([cancel(), cancel()]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
    expect((await Product.findById(rose._id)).stock).toBe(10);
  });
});

describe("order state rules", () => {
  const setup = async () => {
    const customer = await makeUser("customer");
    const admin = await makeUser("admin");
    const rose = await makeProduct({ stock: 10 });
    const created = await placeOrder(customer.token, rose, 1);
    const setStatus = (status) =>
      request(app)
        .put(`/api/orders/${created.body._id}/status`)
        .set(auth(admin.token))
        .send({ status });
    return { customer, rose, created, setStatus };
  };

  test("a delivered order cannot be moved back to confirmed", async () => {
    const { setStatus } = await setup();
    expect((await setStatus("confirmed")).status).toBe(200);
    expect((await setStatus("delivered")).status).toBe(200);
    expect((await setStatus("confirmed")).status).toBe(400);
  });

  test("a pending order cannot jump straight to delivered", async () => {
    const { setStatus } = await setup();
    expect((await setStatus("delivered")).status).toBe(400);
  });

  test("cancelling an order whose product was deleted does not crash", async () => {
    const { customer, rose, created } = await setup();
    await Product.findByIdAndDelete(rose._id);
    const res = await request(app)
      .put(`/api/orders/${created.body._id}/cancel`)
      .set(auth(customer.token));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("cancelled");
  });
});