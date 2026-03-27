const {
  BOARD_TILES,
  CHANCE_CARDS,
  COMMUNITY_CHEST_CARDS,
  STARTING_CASH,
} = require("./gameData");

function cloneTiles() {
  return BOARD_TILES.map((tile) => ({
    ...tile,
    ownerPlayerId: null,
    mortgaged: false,
    houses: 0,
    hotel: false,
  }));
}

function shuffle(array) {
  const copy = [...array];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }

  return copy;
}

function createInitialGameState(room) {
  const startedAt = new Date().toISOString();
  const turnOrder = room.players.map((player) => player.id);

  return {
    roomId: room.id,
    status: "in_progress",
    phase: "roll",
    startedAt,
    winnerPlayerId: null,
    pendingAction: null,
    turn: {
      currentPlayerId: turnOrder[0] || null,
      turnNumber: 1,
      roundNumber: 1,
      turnOrder,
      rolledDoublesCount: 0,
      extraTurnPending: false,
      canRoll: true,
      canEndTurn: false,
      lastRollTotal: 0,
    },
    board: {
      tiles: cloneTiles(),
      totalTiles: BOARD_TILES.length,
    },
    decks: {
      chance: shuffle(CHANCE_CARDS),
      communityChest: shuffle(COMMUNITY_CHEST_CARDS),
      discardedChance: [],
      discardedCommunityChest: [],
    },
    players: room.players.map((player) => ({
      playerId: player.id,
      userId: player.userId,
      username: player.username,
      connected: player.connected,
      position: 0,
      cash: STARTING_CASH,
      properties: [],
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
      connectedAtTurnStart: player.connected,
      reconnectDeadline: null,
    })),
    lastAction: {
      type: "game_started",
      at: startedAt,
      actorPlayerId: room.hostPlayerId,
    },
    eventLog: [
      {
        type: "game_started",
        at: startedAt,
        actorPlayerId: room.hostPlayerId,
      },
    ],
  };
}

module.exports = {
  createInitialGameState,
};
