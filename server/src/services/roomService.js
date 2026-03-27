const { randomUUID } = require("crypto");
const { createRoom, createPlayer } = require("../models/Room");
const { createInitialGameState } = require("../models/GameState");
const gameService = require("./gameService");

class RoomService {
  constructor() {
    this.rooms = new Map();
    this.roomCodes = new Map();
    this.socketMemberships = new Map();
    this.reconnectWindowMs = 60 * 1000;
  }

  listRooms() {
    return Array.from(this.rooms.values()).map((room) => this.toRoomResponse(room));
  }

  getRoom(roomId) {
    const room = this.findRoom(roomId);

    if (!room) {
      throw new Error("Room not found");
    }

    return this.toRoomResponse(room);
  }

  createRoom({ identity, socketId }) {
    this.ensurePlayerIsAvailable(identity.userId);

    const room = createRoom({
      roomCode: this.generateRoomCode(),
      hostIdentity: identity,
      socketId,
    });

    this.rooms.set(room.id, room);
    this.roomCodes.set(room.code, room.id);
    this.registerSocketMembership(socketId, room.id, room.players[0].id);

    return room;
  }

  joinRoom({ roomId, identity, socketId }) {
    const room = this.findRoom(roomId);

    if (!room) {
      throw new Error("Room not found");
    }

    const existingRoom = this.findActiveRoomForUser(identity.userId);

    if (existingRoom && existingRoom.id !== room.id) {
      throw new Error("Player is already assigned to another active room");
    }

    let player = room.players.find((entry) => entry.userId === identity.userId);

    if (player) {
      player.socketId = socketId;
      player.connected = true;
      player.lastSeenAt = new Date().toISOString();
      player.reconnectDeadline = null;
      this.syncGameStatePlayer(room, player);
      this.registerSocketMembership(socketId, room.id, player.id);
      this.touchRoom(room);

      return { room, player, reconnected: true };
    }

    if (room.status !== "waiting") {
      throw new Error("Game has already started in this room");
    }

    player = createPlayer(identity, socketId);
    room.players.push(player);
    this.registerSocketMembership(socketId, room.id, player.id);
    this.touchRoom(room);

    return { room, player, reconnected: false };
  }

  startGame({ roomId, actorUserId }) {
    const room = this.findRoom(roomId);

    if (!room) {
      throw new Error("Room not found");
    }

    const hostPlayer = room.players.find((player) => player.id === room.hostPlayerId);

    if (!hostPlayer || hostPlayer.userId !== actorUserId) {
      throw new Error("Only the host can start the game");
    }

    if (room.status !== "waiting") {
      throw new Error("Game is already in progress");
    }

    if (room.players.length < 2) {
      throw new Error("At least 2 players are required to start");
    }

    room.status = "in_progress";
    room.gameState = createInitialGameState(room);
    this.touchRoom(room);

    return room;
  }

  rollDice({ roomId, actorUserId }) {
    const room = this.requireRoom(roomId);
    gameService.rollDice(room, actorUserId);
    this.syncRoomStatus(room);
    this.touchRoom(room);
    return room;
  }

  buyProperty({ roomId, actorUserId }) {
    const room = this.requireRoom(roomId);
    gameService.buyProperty(room, actorUserId);
    this.syncRoomStatus(room);
    this.touchRoom(room);
    return room;
  }

  skipPropertyPurchase({ roomId, actorUserId }) {
    const room = this.requireRoom(roomId);
    gameService.skipPropertyPurchase(room, actorUserId);
    this.syncRoomStatus(room);
    this.touchRoom(room);
    return room;
  }

  payJailFine({ roomId, actorUserId }) {
    const room = this.requireRoom(roomId);
    gameService.payJailFine(room, actorUserId);
    this.syncRoomStatus(room);
    this.touchRoom(room);
    return room;
  }

  endTurn({ roomId, actorUserId }) {
    const room = this.requireRoom(roomId);
    gameService.endTurn(room, actorUserId);
    this.syncRoomStatus(room);
    this.touchRoom(room);
    return room;
  }

  reconnectPlayer({ identity, socketId }) {
    const room = this.findActiveRoomForUser(identity.userId);

    if (!room) {
      return null;
    }

    const player = room.players.find((entry) => entry.userId === identity.userId);

    if (!player || player.connected) {
      return null;
    }

    player.socketId = socketId;
    player.connected = true;
    player.lastSeenAt = new Date().toISOString();
    player.reconnectDeadline = null;
    this.syncGameStatePlayer(room, player);
    this.registerSocketMembership(socketId, room.id, player.id);
    this.touchRoom(room);

    return { room, player };
  }

  sendChatMessage({ roomId, identity, text }) {
    const room = this.requireRoom(roomId);
    const trimmed = String(text || "").trim();

    if (!trimmed) {
      throw new Error("Message cannot be empty");
    }

    const player = room.players.find((entry) => entry.userId === identity.userId);

    if (!player) {
      throw new Error("Player is not part of this room");
    }

    const message = {
      id: `chat_${randomUUID()}`,
      sender: player.username,
      senderUserId: player.userId,
      text: trimmed.slice(0, 280),
      at: new Date().toISOString(),
    };

    room.chatMessages.unshift(message);
    room.chatMessages = room.chatMessages.slice(0, 50);
    this.touchRoom(room);

    return { room, message };
  }

  handleDisconnect(socketId) {
    const membership = this.socketMemberships.get(socketId);

    if (!membership) {
      return null;
    }

    this.socketMemberships.delete(socketId);

    const room = this.rooms.get(membership.roomId);

    if (!room) {
      return null;
    }

    const player = room.players.find((entry) => entry.id === membership.playerId);

    if (!player) {
      return null;
    }

    player.connected = false;
    player.lastSeenAt = new Date().toISOString();
    player.reconnectDeadline = new Date(
      Date.now() + this.reconnectWindowMs
    ).toISOString();
    this.syncGameStatePlayer(room, player);
    this.touchRoom(room);

    return { room, player };
  }

  toRoomResponse(room) {
    return {
      id: room.id,
      code: room.code,
      status: room.status,
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
      hostPlayerId: room.hostPlayerId,
      players: room.players.map((player) => ({
        id: player.id,
        userId: player.userId,
        username: player.username,
        connected: player.connected,
        joinedAt: player.joinedAt,
        lastSeenAt: player.lastSeenAt,
        reconnectDeadline: player.reconnectDeadline,
      })),
      chatMessages: room.chatMessages,
      gameState: room.gameState,
    };
  }

  findRoom(identifier) {
    if (!identifier) {
      return null;
    }

    if (this.rooms.has(identifier)) {
      return this.rooms.get(identifier);
    }

    const normalizedCode = String(identifier).toUpperCase();
    const roomId = this.roomCodes.get(normalizedCode);

    return roomId ? this.rooms.get(roomId) : null;
  }

  requireRoom(identifier) {
    const room = this.findRoom(identifier);

    if (!room) {
      throw new Error("Room not found");
    }

    return room;
  }

  findActiveRoomForUser(userId) {
    return Array.from(this.rooms.values()).find(
      (room) =>
        room.status !== "finished" &&
        room.players.some((player) => player.userId === userId)
    );
  }

  ensurePlayerIsAvailable(userId) {
    const room = this.findActiveRoomForUser(userId);

    if (room) {
      throw new Error("Player is already assigned to an active room");
    }
  }

  syncGameStatePlayer(room, player) {
    if (!room.gameState) {
      return;
    }

    const gamePlayer = room.gameState.players.find(
      (entry) => entry.playerId === player.id
    );

    if (!gamePlayer) {
      return;
    }

    gamePlayer.connected = player.connected;
    gamePlayer.reconnectDeadline = player.reconnectDeadline;
    room.gameState.lastAction = {
      type: player.connected ? "player_reconnected" : "player_disconnected",
      at: new Date().toISOString(),
      actorPlayerId: player.id,
    };
    room.gameState.eventLog.push(room.gameState.lastAction);
  }

  syncRoomStatus(room) {
    if (room.gameState?.status === "finished") {
      room.status = "finished";
    }
  }

  registerSocketMembership(socketId, roomId, playerId) {
    this.socketMemberships.set(socketId, { roomId, playerId });
  }

  touchRoom(room) {
    room.updatedAt = new Date().toISOString();
  }

  generateRoomCode() {
    let code = "";

    do {
      code = randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
    } while (this.roomCodes.has(code));

    return code;
  }
}

module.exports = new RoomService();
