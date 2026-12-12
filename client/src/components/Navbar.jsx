import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">🌸 Bloom</Link>
      <div className="nav-links">
        <Link to="/assistant">✨ Assistant</Link>
        <Link to="/cart">
          Cart{count > 0 && <span className="badge">{count}</span>}
        </Link>
        {user ? (
          <>
            <Link to="/orders">My orders</Link>
            {user.role === "admin" && <Link to="/admin">Admin</Link>}
            <Link to="/account">Account</Link>
            <span className="greeting">Hi, {user.name}</span>
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}