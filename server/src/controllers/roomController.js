const roomService = require("../services/roomService");

function emitRoomState(io, room) {
  io.to(room.id).emit("room:state", roomService.toRoomResponse(room));
}

function respond(ack, payload) {
  if (typeof ack === "function") {
    ack(payload);
  }
}

function listRooms(_req, res) {
  res.json({
    rooms: roomService.listRooms(),
  });
}

function getRoom(req, res) {
  try {
    const room = roomService.getRoom(req.params.roomId);
    res.json({ room });
  } catch (error) {
    res.status(404).json({ message: error.message });
  }
}

function handleConnection(io, socket) {
  const restoredSession = roomService.reconnectPlayer({
    identity: socket.data.identity,
    socketId: socket.id,
  });

  if (restoredSession) {
    socket.join(restoredSession.room.id);
    emitRoomState(io, restoredSession.room);
    if (restoredSession.room.gameState) {
      socket.emit("game:state", {
        roomId: restoredSession.room.id,
        gameState: restoredSession.room.gameState,
      });
    }
    io.to(restoredSession.room.id).emit("player:reconnected", {
      roomId: restoredSession.room.id,
      playerId: restoredSession.player.id,
      userId: restoredSession.player.userId,
    });
  }

  socket.emit("connection:ready", {
    socketId: socket.id,
    identity: socket.data.identity,
    restoredRoomId: restoredSession?.room.id || null,
  });
}

function createRoom(io, socket, _payload, ack) {
  try {
    const room = roomService.createRoom({
      identity: socket.data.identity,
      socketId: socket.id,
    });

    socket.join(room.id);
    emitRoomState(io, room);

    respond(ack, {
      ok: true,
      room: roomService.toRoomResponse(room),
    });
  } catch (error) {
    respond(ack, {
      ok: false,
      message: error.message,
    });
  }
}

function joinRoom(io, socket, payload, ack) {
  try {
    const { roomId } = payload || {};
    const result = roomService.joinRoom({
      roomId,
      identity: socket.data.identity,
      socketId: socket.id,
    });

    socket.join(result.room.id);
    io.to(result.room.id).emit("player:joined", {
      roomId: result.room.id,
      playerId: result.player.id,
      userId: result.player.userId,
      reconnected: result.reconnected,
    });
    emitRoomState(io, result.room);

    respond(ack, {
      ok: true,
      room: roomService.toRoomResponse(result.room),
      reconnected: result.reconnected,
    });
  } catch (error) {
    respond(ack, {
      ok: false,
      message: error.message,
    });
  }
}

function sendChat(io, socket, payload, ack) {
  try {
    const result = roomService.sendChatMessage({
      roomId: payload?.roomId,
      identity: socket.data.identity,
      text: payload?.text,
    });

    io.to(result.room.id).emit("room:chat_message", {
      roomId: result.room.id,
      message: result.message,
    });
    emitRoomState(io, result.room);

    respond(ack, {
      ok: true,
      message: result.message,
    });
  } catch (error) {
    respond(ack, {
      ok: false,
      message: error.message,
    });
  }
}

function startGame(io, socket, payload, ack) {
  try {
    const { roomId } = payload || {};
    const room = roomService.startGame({
      roomId,
      actorUserId: socket.data.identity.userId,
    });

    io.to(room.id).emit("game:started", {
      roomId: room.id,
      gameState: room.gameState,
    });
    io.to(room.id).emit("game:state", {
      roomId: room.id,
      gameState: room.gameState,
    });
    emitRoomState(io, room);

    respond(ack, {
      ok: true,
      room: roomService.toRoomResponse(room),
    });
  } catch (error) {
    respond(ack, {
      ok: false,
      message: error.message,
    });
  }
}

function syncRoom(socket, payload, ack) {
  try {
    const { roomId } = payload || {};
    const room = roomService.getRoom(roomId);

    respond(ack, {
      ok: true,
      room,
      gameState: room.gameState || null,
    });
  } catch (error) {
    respond(ack, {
      ok: false,
      message: error.message,
    });
  }
}

function handleDisconnect(io, socket) {
  const result = roomService.handleDisconnect(socket.id);

  if (!result) {
    return;
  }

  io.to(result.room.id).emit("player:disconnected", {
    roomId: result.room.id,
    playerId: result.player.id,
    userId: result.player.userId,
    reconnectDeadline: result.player.reconnectDeadline,
  });
  if (result.room.gameState) {
    io.to(result.room.id).emit("game:state", {
      roomId: result.room.id,
      gameState: result.room.gameState,
    });
  }
  emitRoomState(io, result.room);
}

module.exports = {
  listRooms,
  getRoom,
  handleConnection,
  createRoom,
  joinRoom,
  sendChat,
  startGame,
  syncRoom,
  handleDisconnect,
};
