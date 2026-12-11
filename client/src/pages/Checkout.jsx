import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../api/client";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../utils";

export default function Checkout() {
  const { items, total, clearCart } = useCart();
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="card">
        <h2>Your cart is empty</h2>
        <p><Link to="/">Browse bouquets</Link></p>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (address.trim().length < 10) {
      setError("Please enter a full delivery address (at least 10 characters)");
      return;
    }

    setLoading(true);
    try {
      // We send only ids and quantities. The server works out the real prices.
      await api.post("/orders", {
        items: items.map((i) => ({ product: i._id, quantity: i.quantity })),
        deliveryAddress: address.trim(),
        note: note.trim(),
      });
      clearCart();
      navigate("/orders", { state: { placed: true } });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>Checkout</h2>

      {items.map((i) => (
        <div className="summary-row" key={i._id}>
          <span>{i.name} × {i.quantity}</span>
          <span>{formatPrice(i.price * i.quantity)}</span>
        </div>
      ))}
      <div className="summary-row total">
        <span>Total</span>
        <span>{formatPrice(total)}</span>
      </div>

      {error && <p className="error">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label>Delivery address</label>
        <textarea
          rows={3}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="House no, street, city, state, PIN"
        />
        <label>Note (optional)</label>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Add a birthday card"
        />
        <button type="submit" disabled={loading}>
          {loading ? "Placing order..." : "Place order"}
        </button>
      </form>
    </div>
  );
}