const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");
const Product = require("../models/Product");
const { connect, clearDB, disconnect, makeUser, makeProduct, auth } = require("./helpers");

beforeAll(connect);
afterEach(clearDB);
afterAll(disconnect);

let rose;

beforeEach(async () => {
  rose = await makeProduct({ name: "Red Rose Bouquet", price: 899, occasion: ["romance", "anniversary"], colors: ["red"] });
  await makeProduct({ name: "Sunshine Mix", price: 599, occasion: ["birthday"], colors: ["yellow", "white"] });
  await makeProduct({ name: "Pink Peony", price: 1199, occasion: ["wedding"], colors: ["pink"] });
});

const newProduct = { name: "New Bouquet", price: 300, occasion: ["birthday"], colors: ["red"], stock: 5 };

describe("GET /api/products", () => {
  test("lists all products with paging info", async () => {
    const res = await request(app).get("/api/products");
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(3);
    expect(res.body.total).toBe(3);
    expect(res.body.pages).toBe(1);
  });

  test("paginates results", async () => {
    const res = await request(app).get("/api/products").query({ limit: 2, page: 1 });
    expect(res.body.products).toHaveLength(2);
    expect(res.body.pages).toBe(2);
  });

  test("filters by occasion", async () => {
    const res = await request(app).get("/api/products").query({ occasion: "birthday" });
    expect(res.body.products.map((p) => p.name)).toEqual(["Sunshine Mix"]);
  });

  test("filters by maximum price", async () => {
    const res = await request(app).get("/api/products").query({ maxPrice: 700 });
    expect(res.body.products.map((p) => p.name)).toEqual(["Sunshine Mix"]);
  });

  test("searches by name, ignoring case", async () => {
    const res = await request(app).get("/api/products").query({ search: "ROSE" });
    expect(res.body.products.map((p) => p.name)).toEqual(["Red Rose Bouquet"]);
  });

  test("handles special characters in search without crashing", async () => {
    const res = await request(app).get("/api/products").query({ search: "(rose" });
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(0);
  });
});

describe("GET /api/products/:id", () => {
  test("returns one product", async () => {
    const res = await request(app).get(`/api/products/${rose._id}`);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Red Rose Bouquet");
  });

  test("returns 404 for a malformed id", async () => {
    const res = await request(app).get("/api/products/abc");
    expect(res.status).toBe(404);
  });

  test("returns 404 for an id that does not exist", async () => {
    const res = await request(app).get(`/api/products/${new mongoose.Types.ObjectId()}`);
    expect(res.status).toBe(404);
  });
});

describe("POST /api/products", () => {
  test("rejects a request with no token", async () => {
    const res = await request(app).post("/api/products").send(newProduct);
    expect(res.status).toBe(401);
  });

  test("rejects a customer", async () => {
    const customer = await makeUser("customer");
    const res = await request(app).post("/api/products").set(auth(customer.token)).send(newProduct);
    expect(res.status).toBe(403);
  });

  test("lets an admin create a product (and saves it in the database)", async () => {
    const admin = await makeUser("admin");
    const res = await request(app).post("/api/products").set(auth(admin.token)).send(newProduct);
    expect(res.status).toBe(201);
    expect(await Product.findOne({ name: "New Bouquet" })).not.toBeNull();
  });

  test("rejects an invalid price", async () => {
    const admin = await makeUser("admin");
    const res = await request(app)
      .post("/api/products")
      .set(auth(admin.token))
      .send({ ...newProduct, price: -5 });
    expect(res.status).toBe(400);
  });

  test("rejects an unknown occasion", async () => {
    const admin = await makeUser("admin");
    const res = await request(app)
      .post("/api/products")
      .set(auth(admin.token))
      .send({ ...newProduct, occasion: ["funeral"] });
    expect(res.status).toBe(400);
  });
});

describe("PUT and DELETE /api/products/:id", () => {
  test("admin can update stock", async () => {
    const admin = await makeUser("admin");
    const res = await request(app)
      .put(`/api/products/${rose._id}`)
      .set(auth(admin.token))
      .send({ stock: 3 });
    expect(res.status).toBe(200);
    expect((await Product.findById(rose._id)).stock).toBe(3);
  });

  test("admin can delete a product", async () => {
    const admin = await makeUser("admin");
    const res = await request(app).delete(`/api/products/${rose._id}`).set(auth(admin.token));
    expect(res.status).toBe(200);
    expect(await Product.findById(rose._id)).toBeNull();
  });
});