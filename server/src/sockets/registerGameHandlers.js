const roomController = require("../controllers/roomController");
const gameController = require("../controllers/gameController");

function registerGameHandlers(io, socket) {
  roomController.handleConnection(io, socket);

  socket.on("room:create", (payload, ack) => {
    roomController.createRoom(io, socket, payload, ack);
  });

  socket.on("room:join", (payload, ack) => {
    roomController.joinRoom(io, socket, payload, ack);
  });

  socket.on("room:chat_send", (payload, ack) => {
    roomController.sendChat(io, socket, payload, ack);
  });

  socket.on("room:sync", (payload, ack) => {
    roomController.syncRoom(socket, payload, ack);
  });

  socket.on("game:start", (payload, ack) => {
    roomController.startGame(io, socket, payload, ack);
  });

  socket.on("game:roll_dice", (payload, ack) => {
    gameController.rollDice(io, socket, payload, ack);
  });

  socket.on("game:buy_property", (payload, ack) => {
    gameController.buyProperty(io, socket, payload, ack);
  });

  socket.on("game:skip_property", (payload, ack) => {
    gameController.skipPropertyPurchase(io, socket, payload, ack);
  });

  socket.on("game:pay_jail_fine", (payload, ack) => {
    gameController.payJailFine(io, socket, payload, ack);
  });

  socket.on("game:end_turn", (payload, ack) => {
    gameController.endTurn(io, socket, payload, ack);
  });

  socket.on("disconnect", () => {
    roomController.handleDisconnect(io, socket);
  });
}

module.exports = registerGameHandlers;
