import { useCart } from "../context/CartContext";
import { formatPrice, formatLabel } from "../utils";

export default function ProductCard({ product }) {
  const { items, addToCart } = useCart();

  const inCart = items.find((i) => i._id === product._id)?.quantity || 0;
  const limit = Math.min(product.stock, 20);
  const soldOut = product.stock === 0;
  const maxReached = inCart >= limit;

  return (
    <div className="product-card">
      {product.imageUrl ? (
        <img
  src={product.imageUrl}
  alt={product.name}
  className="product-img"
  onError={(e) => {
    e.currentTarget.style.display = "none";
  }}
/>
      ) : (
        <div className="product-img placeholder">🌸</div>
      )}

      <div className="product-body">
        <h3>{product.name}</h3>
        <p className="muted">{product.description}</p>

        <div className="tags">
          {product.occasion.map((o) => (
            <span key={o} className="tag">{formatLabel(o)}</span>
          ))}
        </div>

        <div className="product-footer">
          <strong>{formatPrice(product.price)}</strong>
          {soldOut ? (
            <span className="badge-out">Sold out</span>
          ) : (
            product.stock <= 5 && <span className="badge-low">Only {product.stock} left</span>
          )}
        </div>

        <button disabled={soldOut || maxReached} onClick={() => addToCart(product)}>
          {soldOut ? "Sold out" : maxReached ? "Max in cart" : "Add to cart"}
        </button>
      </div>
    </div>
  );
}