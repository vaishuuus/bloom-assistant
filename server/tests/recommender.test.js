const { recommend } = require("../services/recommender");

const p = (overrides) => ({
  _id: String(Math.random()),
  name: "Bouquet",
  price: 500,
  occasion: [],
  colors: [],
  stock: 5,
  ...overrides,
});

describe("recommend()", () => {
  test("ranks occasion + colour matches first and marks the perfect match", () => {
    const a = p({ name: "A", price: 600, occasion: ["birthday"], colors: ["yellow"] }); // 80
    const b = p({ name: "B", price: 700, occasion: ["birthday"], colors: ["red"] });    // 50
    const c = p({ name: "C", price: 400, occasion: ["wedding"], colors: ["yellow"] });  // 30
    const out = recommend([c, b, a], { occasion: "birthday", color: "yellow", budget: 1000 });

    expect(out.recommendations.map((r) => r.product.name)).toEqual(["A", "B", "C"]);
    expect(out.recommendations[0].perfectMatch).toBe(true);
    expect(out.recommendations[1].perfectMatch).toBe(false);
    expect(out.recommendations[0].reasons.join(" ")).toMatch(/birthday/);
  });

  test("never recommends out-of-stock products", () => {
    const out = recommend(
      [p({ name: "Gone", occasion: ["birthday"], stock: 0 }), p({ name: "Here", occasion: ["birthday"] })],
      { occasion: "birthday" }
    );
    expect(out.recommendations.map((r) => r.product.name)).toEqual(["Here"]);
  });

  test("treats the budget as a hard limit", () => {
    const out = recommend(
      [p({ name: "Pricey", price: 900, occasion: ["birthday"] }), p({ name: "Fair", price: 700, occasion: ["birthday"] })],
      { occasion: "birthday", budget: 800 }
    );
    expect(out.recommendations.map((r) => r.product.name)).toEqual(["Fair"]);
  });

  test("suggests the cheapest option when nothing fits the budget", () => {
    const out = recommend([p({ price: 500 }), p({ name: "Cheapest", price: 300 })], { budget: 100 });
    expect(out.recommendations).toEqual([]);
    expect(out.nearest.name).toBe("Cheapest");
  });

  test("handles everything being sold out", () => {
    const out = recommend([p({ stock: 0 })], { occasion: "birthday" });
    expect(out.recommendations).toEqual([]);
    expect(out.nearest).toBeNull();
    expect(out.message).toMatch(/sold out/i);
  });

  test("falls back to closest options when the preferences match nothing", () => {
    const out = recommend([p({ occasion: ["birthday"] })], { occasion: "wedding" });
    expect(out.recommendations).toHaveLength(1);
    expect(out.message).toMatch(/couldn't find a match/i);
  });

  test("works with no preferences and returns the priciest first", () => {
    const products = [100, 200, 300, 400].map((price) => p({ price }));
    const out = recommend(products, {});
    expect(out.recommendations).toHaveLength(3);
    expect(out.recommendations[0].product.price).toBe(400);
  });

  test("returns at most 3 results", () => {
    const products = Array.from({ length: 6 }, () => p({ occasion: ["birthday"] }));
    expect(recommend(products, { occasion: "birthday" }).recommendations).toHaveLength(3);
  });
});