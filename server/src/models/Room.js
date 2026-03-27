const { randomUUID } = require("crypto");

function createPlayer(identity, socketId) {
  return {
    id: `player_${randomUUID()}`,
    userId: identity.userId,
    username: identity.username,
    socketId,
    connected: true,
    joinedAt: new Date().toISOString(),
    lastSeenAt: new Date().toISOString(),
    reconnectDeadline: null,
  };
}

function createRoom({ roomCode, hostIdentity, socketId }) {
  const hostPlayer = createPlayer(hostIdentity, socketId);
  const now = new Date().toISOString();

  return {
    id: `room_${randomUUID()}`,
    code: roomCode,
    hostPlayerId: hostPlayer.id,
    status: "waiting",
    createdAt: now,
    updatedAt: now,
    players: [hostPlayer],
    chatMessages: [],
    gameState: null,
  };
}

module.exports = {
  createRoom,
  createPlayer,
};
