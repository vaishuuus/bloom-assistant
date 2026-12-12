require("dns").setServers(["8.8.8.8", "8.8.4.4"]); // only keep this if you needed the DNS fix
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware"); // NEW (import)

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Server is running" });
});

app.use("/api/auth", require("./routes/authRoutes")); // NEW (auth route, below health)

app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/assistant", require("./routes/assistantRoutes"));
app.use(notFound);     // NEW (error handlers, after ALL routes)
app.use(errorHandler); // NEW

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});