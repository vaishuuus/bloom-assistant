import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import ProductCard from "../components/ProductCard";
import { OCCASIONS, COLORS } from "../constants";
import { formatLabel } from "../utils";

export default function Home() {
  const [searchInput, setSearchInput] = useState(""); // what the user is typing
  const [search, setSearch] = useState("");           // what we actually search for
  const [occasion, setOccasion] = useState("");
  const [color, setColor] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ products: [], pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Wait 400ms after the user stops typing before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch products whenever a filter or the page changes
  useEffect(() => {
    let cancelled = false;

    const params = { page, limit: 6 };
    if (search) params.search = search;
    if (occasion) params.occasion = occasion;
    if (color) params.color = color;
    if (maxPrice) params.maxPrice = maxPrice;

    api
      .get("/products", { params })
      .then(({ data }) => {
        if (cancelled) return;
        setData(data);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // If filters change before the answer arrives, ignore the old answer
    return () => {
      cancelled = true;
    };
  }, [search, occasion, color, maxPrice, page]);

  // Changing a filter sends the user back to page 1
  const updateFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setOccasion("");
    setColor("");
    setMaxPrice("");
    setPage(1);
  };

  const hasFilters = searchInput || occasion || color || maxPrice;

  return (
    <div>
      <h1>🌸 Bloom Flower Shop</h1>

      <div className="card filters">
        <input
          placeholder="Search bouquets..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select value={occasion} onChange={updateFilter(setOccasion)}>
          <option value="">All occasions</option>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>{formatLabel(o)}</option>
          ))}
        </select>
        <select value={color} onChange={updateFilter(setColor)}>
          <option value="">All colors</option>
          {COLORS.map((c) => (
            <option key={c} value={c}>{formatLabel(c)}</option>
          ))}
        </select>
        <select value={maxPrice} onChange={updateFilter(setMaxPrice)}>
          <option value="">Any price</option>
          <option value="500">Up to ₹500</option>
          <option value="750">Up to ₹750</option>
          <option value="1000">Up to ₹1,000</option>
        </select>
        {hasFilters && (
          <button className="secondary" onClick={clearFilters}>Clear</button>
        )}
      </div>

      {error && <p className="error">{error}</p>}
      {loading && <p>Loading bouquets...</p>}

      {!loading && !error && (
        <>
          <p className="muted">{data.total} bouquet(s) found</p>

          {data.products.length === 0 ? (
            <div className="card">
              <p>No bouquets match your filters. Try clearing them.</p>
            </div>
          ) : (
            <div className="product-grid">
              {data.products.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}

          {data.pages > 1 && (
            <div className="pagination">
              <button
                className="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span>Page {page} of {data.pages}</span>
              <button
                className="secondary"
                disabled={page >= data.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}