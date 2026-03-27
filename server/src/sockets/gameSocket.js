const { Server } = require("socket.io");
const socketAuth = require("./socketAuth");
const registerGameHandlers = require("./registerGameHandlers");

function getAllowedOrigins() {
  const configured = String(process.env.CLIENT_URL || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  const defaults = ["http://localhost:5173", "http://127.0.0.1:5173"];
  return Array.from(new Set([...configured, ...defaults]));
}

function initializeSocketServer(server) {
  const allowedOrigins = getAllowedOrigins();

  const io = new Server(server, {
    cors: {
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }

        callback(new Error("Socket origin is not allowed"));
      },
      credentials: true,
    },
  });

  io.use(socketAuth);

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);
    registerGameHandlers(io, socket);
  });

  return io;
}

module.exports = initializeSocketServer;
