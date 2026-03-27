const roomService = require("../services/roomService");

function respond(ack, payload) {
  if (typeof ack === "function") {
    ack(payload);
  }
}

function emitGameState(io, room) {
  io.to(room.id).emit("game:state", {
    roomId: room.id,
    gameState: room.gameState,
  });
  io.to(room.id).emit("room:state", roomService.toRoomResponse(room));
}

function emitGameFinished(io, room) {
  if (room.gameState?.status !== "finished") {
    return;
  }

  io.to(room.id).emit("game:finished", {
    roomId: room.id,
    winnerPlayerId: room.gameState.winnerPlayerId,
    gameState: room.gameState,
  });
}

function executeAction(io, socket, ack, action) {
  try {
    const room = action();

    io.to(room.id).emit("game:event", room.gameState.lastAction);
    emitGameState(io, room);
    emitGameFinished(io, room);

    respond(ack, {
      ok: true,
      room: roomService.toRoomResponse(room),
      gameState: room.gameState,
      lastAction: room.gameState.lastAction,
    });
  } catch (error) {
    respond(ack, {
      ok: false,
      message: error.message,
    });
    socket.emit("game:error", {
      message: error.message,
    });
  }
}

function rollDice(io, socket, payload, ack) {
  executeAction(io, socket, ack, () =>
    roomService.rollDice({
      roomId: payload?.roomId,
      actorUserId: socket.data.identity.userId,
    })
  );
}

function buyProperty(io, socket, payload, ack) {
  executeAction(io, socket, ack, () =>
    roomService.buyProperty({
      roomId: payload?.roomId,
      actorUserId: socket.data.identity.userId,
    })
  );
}

function skipPropertyPurchase(io, socket, payload, ack) {
  executeAction(io, socket, ack, () =>
    roomService.skipPropertyPurchase({
      roomId: payload?.roomId,
      actorUserId: socket.data.identity.userId,
    })
  );
}

function payJailFine(io, socket, payload, ack) {
  executeAction(io, socket, ack, () =>
    roomService.payJailFine({
      roomId: payload?.roomId,
      actorUserId: socket.data.identity.userId,
    })
  );
}

function endTurn(io, socket, payload, ack) {
  executeAction(io, socket, ack, () =>
    roomService.endTurn({
      roomId: payload?.roomId,
      actorUserId: socket.data.identity.userId,
    })
  );
}

module.exports = {
  rollDice,
  buyProperty,
  skipPropertyPurchase,
  payJailFine,
  endTurn,
};

