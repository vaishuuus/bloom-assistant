import { useState } from "react";
import AdminProducts from "../components/AdminProducts";
import AdminOrders from "../components/AdminOrders";

export default function Admin() {
  const [tab, setTab] = useState("products");

  return (
    <div>
      <h2>Admin dashboard</h2>
      <div className="tabs">
        <button
          className={tab === "products" ? "" : "secondary"}
          onClick={() => setTab("products")}
        >
          Products
        </button>
        <button
          className={tab === "orders" ? "" : "secondary"}
          onClick={() => setTab("orders")}
        >
          Orders
        </button>
      </div>
      {tab === "products" ? <AdminProducts /> : <AdminOrders />}
    </div>
  );
}