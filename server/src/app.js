const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const roomRoutes = require("./routes/roomRoutes");

const app = express();

function getAllowedOrigins() {
  const configured = String(process.env.CLIENT_URL || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  const defaults = ["http://localhost:5173", "http://127.0.0.1:5173"];
  return Array.from(new Set([...configured, ...defaults]));
}

const allowedOrigins = getAllowedOrigins();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("CORS origin is not allowed"));
    },
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);

module.exports = app;
