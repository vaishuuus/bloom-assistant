import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../utils";

export default function Cart() {
  const { items, updateQuantity, removeFromCart, clearCart, total } = useCart();

  if (items.length === 0) {
    return (
      <div className="card">
        <h2>Your cart is empty</h2>
        <p><Link to="/">Browse bouquets</Link></p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Your cart</h2>

      {items.map((item) => (
        <div className="cart-row" key={item._id}>
          <div className="cart-info">
            <strong>{item.name}</strong>
            <span className="muted">{formatPrice(item.price)} each</span>
          </div>

          <div className="qty">
            <button
              className="qty-btn"
              onClick={() => updateQuantity(item._id, item.quantity - 1)}
              disabled={item.quantity <= 1}
            >
              −
            </button>
            <span>{item.quantity}</span>
            <button
              className="qty-btn"
              onClick={() => updateQuantity(item._id, item.quantity + 1)}
              disabled={item.quantity >= Math.min(item.stock, 20)}
            >
              +
            </button>
          </div>

          <div className="line-total">{formatPrice(item.price * item.quantity)}</div>
          <button className="link-btn" onClick={() => removeFromCart(item._id)}>
            Remove
          </button>
        </div>
      ))}

      <div className="cart-total">
        <button className="secondary" onClick={clearCart}>Clear cart</button>
        <h3>Total: {formatPrice(total)}</h3>
      </div>

      <Link to="/checkout" className="btn">Proceed to checkout</Link>
    </div>
  );
}