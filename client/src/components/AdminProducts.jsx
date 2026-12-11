import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import { OCCASIONS } from "../constants";
import { formatPrice, formatLabel } from "../utils";

const emptyForm = {
  name: "", description: "", price: "", stock: "",
  occasion: [], colors: "", imageUrl: "",
};

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState(null);   // null = form closed
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () =>
    api
      .get("/products", { params: { limit: 50 } })
      .then(({ data }) => setProducts(data.products))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setForm(emptyForm);
    setEditingId(null);
    setFormError("");
  };

  const openEdit = (p) => {
    setForm({
      name: p.name,
      description: p.description || "",
      price: p.price,
      stock: p.stock,
      occasion: p.occasion,
      colors: p.colors.join(", "),
      imageUrl: p.imageUrl || "",
    });
    setEditingId(p._id);
    setFormError("");
  };

  const setField = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const toggleOccasion = (o) =>
    setForm({
      ...form,
      occasion: form.occasion.includes(o)
        ? form.occasion.filter((x) => x !== o)
        : [...form.occasion, o],
    });

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!form.name.trim()) return setFormError("Name is required");
    if (!(Number(form.price) > 0)) return setFormError("Price must be greater than 0");
    if (Number(form.stock) < 0) return setFormError("Stock cannot be negative");

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      stock: Number(form.stock || 0),
      occasion: form.occasion,
      colors: form.colors.split(",").map((c) => c.trim()).filter(Boolean),
      imageUrl: form.imageUrl.trim(),
    };

    setSaving(true);
    try {
      if (editingId) await api.put(`/products/${editingId}`, payload);
      else await api.post("/products", payload);
      setForm(null);
      await load();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await api.delete(`/products/${p._id}`);
      setProducts((prev) => prev.filter((x) => x._id !== p._id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <p>Loading products...</p>;

  return (
    <div>
      {error && <p className="error">{error}</p>}

      {!form && (
        <button onClick={openNew} style={{ marginBottom: 16 }}>+ Add product</button>
      )}

      {form && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3>{editingId ? "Edit product" : "New product"}</h3>
          {formError && <p className="error">{formError}</p>}
          <form onSubmit={handleSave}>
            <label>Name</label>
            <input value={form.name} onChange={setField("name")} />
            <label>Description</label>
            <input value={form.description} onChange={setField("description")} />
            <label>Price (₹)</label>
            <input type="number" value={form.price} onChange={setField("price")} />
            <label>Stock</label>
            <input type="number" value={form.stock} onChange={setField("stock")} />
            <label>Occasions</label>
            <div className="checks">
              {OCCASIONS.map((o) => (
                <label key={o} className="check">
                  <input
                    type="checkbox"
                    checked={form.occasion.includes(o)}
                    onChange={() => toggleOccasion(o)}
                  />
                  {formatLabel(o)}
                </label>
              ))}
            </div>
            <label>Colors (comma separated)</label>
            <input
              value={form.colors}
              onChange={setField("colors")}
              placeholder="red, white"
            />
            <label>Image path or URL</label>
            <input
              value={form.imageUrl}
              onChange={setField("imageUrl")}
              placeholder="/images/red-rose.jpg"
            />
            <div className="row-actions">
              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </button>
              <button type="button" className="secondary" onClick={() => setForm(null)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {products.map((p) => (
          <div className="admin-row" key={p._id}>
            <div className="cart-info">
              <strong>{p.name}</strong>
              <span className="muted">
                {formatPrice(p.price)} · stock {p.stock}
              </span>
            </div>
            <button className="secondary" onClick={() => openEdit(p)}>Edit</button>
            <button className="link-btn" onClick={() => handleDelete(p)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}