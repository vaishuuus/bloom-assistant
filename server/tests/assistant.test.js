const request = require("supertest");
const app = require("../app");
const { connect, clearDB, disconnect, makeProduct } = require("./helpers");

beforeAll(connect);
afterEach(clearDB);
afterAll(disconnect);

describe("POST /api/assistant/recommend", () => {
  test("returns recommendations for valid answers", async () => {
    await makeProduct({ name: "Sunshine", price: 600, occasion: ["birthday"], colors: ["yellow"] });
    const res = await request(app)
      .post("/api/assistant/recommend")
      .send({ occasion: "birthday", budget: 700, color: "yellow" });
    expect(res.status).toBe(200);
    expect(res.body.recommendations[0].product.name).toBe("Sunshine");
  });

  test("treats colour case-insensitively", async () => {
    await makeProduct({ name: "Rose", colors: ["red"] });
    const res = await request(app).post("/api/assistant/recommend").send({ color: "RED" });
    expect(res.body.recommendations[0].product.name).toBe("Rose");
  });

  test("works with an empty body", async () => {
    const res = await request(app).post("/api/assistant/recommend").send({});
    expect(res.status).toBe(200);
  });

  test("rejects an unknown occasion and a negative budget", async () => {
    const a = await request(app).post("/api/assistant/recommend").send({ occasion: "funeral" });
    const b = await request(app).post("/api/assistant/recommend").send({ budget: -5 });
    expect(a.status).toBe(400);
    expect(b.status).toBe(400);
  });
});