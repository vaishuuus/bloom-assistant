import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api, { getErrorMessage } from "../api/client";
import { formatPrice } from "../utils";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const location = useLocation();

  useEffect(() => {
    api
      .get("/orders/my")
      .then(({ data }) => setOrders(data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this order?")) return;
    setError("");
    try {
      const { data } = await api.put(`/orders/${id}/cancel`);
      setOrders((prev) => prev.map((o) => (o._id === id ? data : o)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <p>Loading orders...</p>;

  return (
    <div>
      <h2>My orders</h2>
      {location.state?.placed && (
        <p className="success">Order placed! Thank you 🌸</p>
      )}
      {error && <p className="error">{error}</p>}

      {orders.length === 0 ? (
        <div className="card">
          <p>No orders yet. <Link to="/">Browse bouquets</Link></p>
        </div>
      ) : (
        orders.map((o) => (
          <div className="card order-card" key={o._id}>
            <div className="order-head">
              <span className="muted">
                {new Date(o.createdAt).toLocaleString("en-IN")}
              </span>
              <span className={`status status-${o.status}`}>{o.status}</span>
            </div>

            {o.items.map((i) => (
              <div className="summary-row" key={i.product}>
                <span>{i.name} × {i.quantity}</span>
                <span>{formatPrice(i.price * i.quantity)}</span>
              </div>
            ))}

            <div className="summary-row total">
              <span>Total</span>
              <span>{formatPrice(o.total)}</span>
            </div>
            <p className="muted">Deliver to: {o.deliveryAddress}</p>
            {o.note && <p className="muted">Note: {o.note}</p>}

            {o.status === "pending" && (
              <button className="secondary" onClick={() => handleCancel(o._id)}>
                Cancel order
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}