const MAX_RESULTS = 3;
const POINTS = { occasion: 50, color: 30 };

const scoreProduct = (product, { occasion, color, budget }) => {
  const reasons = [];
  let score = 0;

  const occasionMatch = Boolean(occasion) && (product.occasion || []).includes(occasion);
  const colorMatch = Boolean(color) && (product.colors || []).includes(color);

  if (occasionMatch) {
    score += POINTS.occasion;
    reasons.push(`Perfect for ${occasion.replace("-", " ")}`);
  }
  if (colorMatch) {
    score += POINTS.color;
    reasons.push(`Comes in ${color}`);
  }
  if (budget) {
    reasons.push(`Within your ₹${budget.toLocaleString("en-IN")} budget`);
  }
  if (reasons.length === 0) {
    reasons.push("Available now");
  }

  // Perfect = matches every preference the customer actually gave
  const perfectMatch = (!occasion || occasionMatch) && (!color || colorMatch);

  return { product, score, reasons, perfectMatch };
};

// Pure function: takes products in, gives recommendations out (easy to unit test)
const recommend = (products, { occasion, color, budget } = {}) => {
  const prefs = { occasion, color, budget };
  const hasPrefs = Boolean(occasion || color);

  const inStock = products.filter((p) => p.stock > 0);
  const withinBudget = budget ? inStock.filter((p) => p.price <= budget) : inStock;

  // Nothing at all fits the budget: suggest the cheapest sensible option
  if (withinBudget.length === 0) {
    const pool = occasion ? inStock.filter((p) => (p.occasion || []).includes(occasion)) : inStock;
    const nearest =
      [...(pool.length ? pool : inStock)].sort((a, b) => a.price - b.price)[0] || null;

    return {
      message: nearest
        ? "I couldn't find anything within that budget. The closest option is below."
        : "Sorry, everything is sold out right now. Please check back soon!",
      recommendations: [],
      nearest,
    };
  }

  const ranked = withinBudget
    .map((p) => scoreProduct(p, prefs))
    .sort((a, b) => b.score - a.score || b.product.price - a.product.price);

  // With preferences, only show products that matched something
  const relevant = hasPrefs ? ranked.filter((r) => r.score > 0) : ranked;
  const picks = (relevant.length ? relevant : ranked).slice(0, MAX_RESULTS);

  let message;
  if (hasPrefs && relevant.length === 0) {
    message = "I couldn't find a match for that, but these are the closest options in your budget.";
  } else if (picks.some((r) => r.perfectMatch)) {
    message = "Here are my top picks for you 🌸";
  } else {
    message = "No exact match, but these come close.";
  }

  return { message, recommendations: picks, nearest: null };
};

module.exports = { recommend, scoreProduct };