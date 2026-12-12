const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");
const Product = require("../models/Product");
const { connect, clearDB, disconnect, makeUser, makeProduct, auth } = require("./helpers");

beforeAll(connect);
afterEach(clearDB);
afterAll(disconnect);

let customer, admin, rose, lily;

beforeEach(async () => {
  customer = await makeUser("customer");
  admin = await makeUser("admin");
  rose = await makeProduct({ name: "Rose", price: 500, stock: 10 });
  lily = await makeProduct({ name: "Lily", price: 300, stock: 5 });
});

const address = "12 Rose Lane, Jaipur, Rajasthan";

const placeOrder = (token, items, extra = {}) =>
  request(app)
    .post("/api/orders")
    .set(auth(token))
    .send({ items, deliveryAddress: address, ...extra });

const item = (product, quantity) => ({ product: product._id.toString(), quantity });
const stockOf = async (product) => (await Product.findById(product._id)).stock;

describe("POST /api/orders", () => {
  test("requires login", async () => {
    const res = await request(app)
      .post("/api/orders")
      .send({ items: [item(rose, 1)], deliveryAddress: address });
    expect(res.status).toBe(401);
  });

  test("creates an order, calculates the total and reduces stock", async () => {
    const res = await placeOrder(customer.token, [item(rose, 2), item(lily, 1)]);
    expect(res.status).toBe(201);
    expect(res.body.total).toBe(1300); // 2 x 500 + 1 x 300
    expect(res.body.status).toBe("pending");
    expect(await stockOf(rose)).toBe(8);
    expect(await stockOf(lily)).toBe(4);
  });

  test("ignores a price sent by the client", async () => {
    const res = await placeOrder(customer.token, [{ ...item(rose, 2), price: 1 }]);
    expect(res.status).toBe(201);
    expect(res.body.total).toBe(1000);
  });

  test("merges duplicate lines for the same product", async () => {
    const res = await placeOrder(customer.token, [item(rose, 1), item(rose, 2)]);
    expect(res.status).toBe(201);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(3);
    expect(await stockOf(rose)).toBe(7);
  });

  test("rejects an order bigger than the stock and leaves stock unchanged", async () => {
    const res = await placeOrder(customer.token, [item(lily, 20)]);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/not enough stock/i);
    expect(await stockOf(lily)).toBe(5);
  });

  test("rolls back stock already taken when a later item fails", async () => {
    const res = await placeOrder(customer.token, [item(rose, 2), item(lily, 20)]);
    expect(res.status).toBe(400);
    expect(await stockOf(rose)).toBe(10); // the 2 taken were put back
  });

  test("returns 404 for an unknown product", async () => {
    const res = await placeOrder(customer.token, [
      { product: new mongoose.Types.ObjectId().toString(), quantity: 1 },
    ]);
    expect(res.status).toBe(404);
  });

  test("validates quantity, items and address", async () => {
    expect((await placeOrder(customer.token, [item(rose, 0)])).status).toBe(400);
    expect((await placeOrder(customer.token, [])).status).toBe(400);
    expect((await placeOrder(customer.token, [item(rose, 1)], { deliveryAddress: "Jaipur" })).status).toBe(400);
  });
});

describe("viewing orders", () => {
  test("a customer only sees their own orders", async () => {
    await placeOrder(customer.token, [item(rose, 1)]);
    await placeOrder(admin.token, [item(lily, 1)]);
    const res = await request(app).get("/api/orders/my").set(auth(customer.token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  test("a customer cannot list all orders, an admin can", async () => {
    await placeOrder(customer.token, [item(rose, 1)]);
    const denied = await request(app).get("/api/orders").set(auth(customer.token));
    expect(denied.status).toBe(403);
    const allowed = await request(app).get("/api/orders").set(auth(admin.token));
    expect(allowed.status).toBe(200);
    expect(allowed.body[0].user.email).toBe(customer.email);
  });

  test("a customer cannot open someone else's order", async () => {
    const other = await makeUser("customer");
    const created = await placeOrder(customer.token, [item(rose, 1)]);
    const res = await request(app).get(`/api/orders/${created.body._id}`).set(auth(other.token));
    expect(res.status).toBe(403);
  });
});

describe("cancelling and status changes", () => {
  test("cancelling a pending order restores stock", async () => {
    const created = await placeOrder(customer.token, [item(rose, 2)]);
    expect(await stockOf(rose)).toBe(8);
    const res = await request(app)
      .put(`/api/orders/${created.body._id}/cancel`)
      .set(auth(customer.token));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("cancelled");
    expect(await stockOf(rose)).toBe(10);
  });

  test("a customer cannot cancel someone else's order", async () => {
    const other = await makeUser("customer");
    const created = await placeOrder(customer.token, [item(rose, 1)]);
    const res = await request(app)
      .put(`/api/orders/${created.body._id}/cancel`)
      .set(auth(other.token));
    expect(res.status).toBe(403);
  });

  test("admin can confirm an order, after which it cannot be cancelled", async () => {
    const created = await placeOrder(customer.token, [item(rose, 1)]);
    const confirmed = await request(app)
      .put(`/api/orders/${created.body._id}/status`)
      .set(auth(admin.token))
      .send({ status: "confirmed" });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.status).toBe("confirmed");

    const cancel = await request(app)
      .put(`/api/orders/${created.body._id}/cancel`)
      .set(auth(customer.token));
    expect(cancel.status).toBe(400);
  });

  test("admin cannot set an invalid status", async () => {
    const created = await placeOrder(customer.token, [item(rose, 1)]);
    const res = await request(app)
      .put(`/api/orders/${created.body._id}/status`)
      .set(auth(admin.token))
      .send({ status: "teleported" });
    expect(res.status).toBe(400);
  });
});