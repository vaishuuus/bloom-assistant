export const formatPrice = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

// "get-well" becomes "Get well"
export const formatLabel = (s) =>
  s.charAt(0).toUpperCase() + s.slice(1).replace("-", " ");