import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import { formatPrice } from "../utils";

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .get("/orders", { params: status ? { status } : {} })
      .then(({ data }) => {
        if (cancelled) return;
        setOrders(data);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status]);

  const changeStatus = async (id, newStatus) => {
    setError("");
    try {
      const { data } = await api.put(`/orders/${id}/status`, { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o._id === id ? { ...o, status: data.status } : o))
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <select
        value={status}
        onChange={(e) => {
          setLoading(true);
          setStatus(e.target.value);
        }}
        style={{ marginBottom: 16 }}
      >
        <option value="">All orders</option>
        <option value="pending">Pending</option>
        <option value="confirmed">Confirmed</option>
        <option value="delivered">Delivered</option>
        <option value="cancelled">Cancelled</option>
      </select>

      {error && <p className="error">{error}</p>}
      {loading && <p>Loading orders...</p>}
      {!loading && orders.length === 0 && <p>No orders found.</p>}

      {orders.map((o) => (
        <div className="card order-card" key={o._id}>
          <div className="order-head">
            <strong>{o.user?.name} ({o.user?.email})</strong>
            <span className={`status status-${o.status}`}>{o.status}</span>
          </div>
          <p className="muted">{new Date(o.createdAt).toLocaleString("en-IN")}</p>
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

          <div className="row-actions">
            {o.status === "pending" && (
              <button onClick={() => changeStatus(o._id, "confirmed")}>Confirm</button>
            )}
            {o.status === "confirmed" && (
              <button onClick={() => changeStatus(o._id, "delivered")}>Mark delivered</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}