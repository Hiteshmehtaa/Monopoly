require("dotenv").config();
const http = require("http");
const app = require("./app");
const connectDatabase = require("./config/db");
const initializeSocketServer = require("./sockets/gameSocket");

const PORT = process.env.PORT || 5001;

async function startServer() {
  await connectDatabase();

  const server = http.createServer(app);
  initializeSocketServer(server);

  server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});

