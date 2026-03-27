const { randomUUID } = require("crypto");
const jwt = require("jsonwebtoken");

function buildGuestIdentity(socket) {
  const auth = socket.handshake.auth || {};
  const sessionId = auth.sessionId || `guest_${randomUUID()}`;
  const username = auth.username || `Guest-${sessionId.slice(-4)}`;

  return {
    userId: sessionId,
    username,
    isGuest: true,
  };
}

function socketAuth(socket, next) {
  const token = socket.handshake.auth?.token;

  if (!token) {
    socket.data.identity = buildGuestIdentity(socket);
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.data.identity = {
      userId: decoded.userId,
      username: socket.handshake.auth?.username || `Player-${decoded.userId.slice(-4)}`,
      isGuest: false,
    };
    return next();
  } catch (_error) {
    socket.data.identity = buildGuestIdentity(socket);
    return next();
  }
}

module.exports = socketAuth;

