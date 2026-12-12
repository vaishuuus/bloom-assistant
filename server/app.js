const express = require("express");
const cors = require("cors");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

app.use(cors());
app.use(express.json());
// Express 5 leaves req.body undefined when no body is sent; keep it an object
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Server is running" });
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/assistant", require("./routes/assistantRoutes"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;