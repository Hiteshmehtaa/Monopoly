const {
  GO_SALARY,
  JAIL_POSITION,
  GOTO_JAIL_POSITION,
  JAIL_FINE,
} = require("../models/gameData");

class GameService {
  rollDice(room, actorUserId) {
    const state = this.getState(room);
    const player = this.getCurrentPlayerByUserId(state, actorUserId);

    this.ensureGameActive(state);
    this.ensurePlayerCanAct(player);

    if (!state.turn.canRoll || state.phase !== "roll") {
      throw new Error("Current player cannot roll right now");
    }

    const die1 = this.randomDie();
    const die2 = this.randomDie();
    const total = die1 + die2;
    const isDouble = die1 === die2;

    state.turn.canRoll = false;
    state.turn.lastRollTotal = total;
    state.turn.extraTurnPending = false;
    this.recordEvent(state, "dice_rolled", player.playerId, {
      die1,
      die2,
      total,
      isDouble,
    });

    if (player.inJail) {
      return this.resolveJailRoll(state, player, { die1, die2, total, isDouble });
    }

    if (isDouble) {
      state.turn.rolledDoublesCount += 1;
      state.turn.extraTurnPending = true;
    } else {
      state.turn.rolledDoublesCount = 0;
    }

    if (state.turn.rolledDoublesCount >= 3) {
      this.sendPlayerToJail(state, player, "rolled_three_doubles");
      this.advanceTurn(state);
      return state;
    }

    this.movePlayer(state, player, total, { collectGo: true });
    this.resolveTile(state, player, { rollTotal: total, isDouble });

    if (state.status === "finished" || player.bankrupt) {
      return state;
    }

    if (state.pendingAction) {
      state.phase = "purchase";
      return state;
    }

    if (player.inJail) {
      this.advanceTurn(state);
      return state;
    }

    if (state.turn.extraTurnPending) {
      state.phase = "roll";
      state.turn.canRoll = true;
      state.turn.canEndTurn = false;
      this.recordEvent(state, "extra_turn_awarded", player.playerId, {});
      return state;
    }

    state.phase = "end_turn";
    state.turn.canEndTurn = true;
    return state;
  }

  buyProperty(room, actorUserId) {
    const state = this.getState(room);
    const player = this.getCurrentPlayerByUserId(state, actorUserId);

    this.ensureGameActive(state);
    this.ensurePlayerCanAct(player);

    if (!state.pendingAction || state.pendingAction.type !== "purchase_property") {
      throw new Error("There is no property available to purchase");
    }

    if (state.pendingAction.playerId !== player.playerId) {
      throw new Error("Only the active player can purchase this property");
    }

    const tile = this.getTileByIndex(state, state.pendingAction.tileIndex);

    if (!tile || !this.isPurchasableTile(tile) || tile.ownerPlayerId) {
      throw new Error("Property is not available for purchase");
    }

    if (player.cash < tile.price) {
      throw new Error("Player does not have enough cash");
    }

    player.cash -= tile.price;
    player.properties.push(tile.index);
    tile.ownerPlayerId = player.playerId;

    this.recordEvent(state, "property_purchased", player.playerId, {
      tileIndex: tile.index,
      propertyName: tile.name,
      price: tile.price,
    });

    state.pendingAction = null;
    this.prepareNextDecisionAfterPurchase(state, player);

    return state;
  }

  skipPropertyPurchase(room, actorUserId) {
    const state = this.getState(room);
    const player = this.getCurrentPlayerByUserId(state, actorUserId);

    this.ensureGameActive(state);
    this.ensurePlayerCanAct(player);

    if (!state.pendingAction || state.pendingAction.type !== "purchase_property") {
      throw new Error("There is no property purchase to skip");
    }

    if (state.pendingAction.playerId !== player.playerId) {
      throw new Error("Only the active player can skip this property purchase");
    }

    this.recordEvent(state, "property_purchase_skipped", player.playerId, {
      tileIndex: state.pendingAction.tileIndex,
    });

    state.pendingAction = null;
    this.prepareNextDecisionAfterPurchase(state, player);

    return state;
  }

  payJailFine(room, actorUserId) {
    const state = this.getState(room);
    const player = this.getCurrentPlayerByUserId(state, actorUserId);

    this.ensureGameActive(state);
    this.ensurePlayerCanAct(player);

    if (!player.inJail) {
      throw new Error("Player is not in jail");
    }

    if (player.cash < JAIL_FINE) {
      throw new Error("Player does not have enough cash to pay the jail fine");
    }

    player.cash -= JAIL_FINE;
    player.inJail = false;
    player.jailTurns = 0;
    state.phase = "roll";
    state.turn.canRoll = true;

    this.recordEvent(state, "jail_fine_paid", player.playerId, {
      amount: JAIL_FINE,
    });

    return state;
  }

  endTurn(room, actorUserId) {
    const state = this.getState(room);
    const player = this.getCurrentPlayerByUserId(state, actorUserId);

    this.ensureGameActive(state);
    this.ensurePlayerCanAct(player);

    if (!state.turn.canEndTurn || state.phase !== "end_turn") {
      throw new Error("Current player cannot end the turn right now");
    }

    this.recordEvent(state, "turn_ended", player.playerId, {});
    this.advanceTurn(state);

    return state;
  }

  getState(room) {
    if (!room || !room.gameState) {
      throw new Error("Game has not started yet");
    }

    return room.gameState;
  }

  getCurrentPlayerByUserId(state, actorUserId) {
    const player = state.players.find(
      (entry) =>
        entry.userId === actorUserId &&
        entry.playerId === state.turn.currentPlayerId
    );

    if (!player) {
      throw new Error("It is not this player's turn");
    }

    return player;
  }

  ensureGameActive(state) {
    if (state.status !== "in_progress") {
      throw new Error("Game is not active");
    }
  }

  ensurePlayerCanAct(player) {
    if (player.bankrupt) {
      throw new Error("Bankrupt players cannot act");
    }
  }

  resolveJailRoll(state, player, dice) {
    if (dice.isDouble) {
      player.inJail = false;
      player.jailTurns = 0;
      this.recordEvent(state, "jail_escape", player.playerId, {
        method: "rolled_double",
      });
      this.movePlayer(state, player, dice.total, { collectGo: true });
      this.resolveTile(state, player, { rollTotal: dice.total, isDouble: true });

      if (!state.pendingAction && !player.bankrupt && state.status === "in_progress") {
        state.phase = "end_turn";
        state.turn.canEndTurn = true;
      }

      return state;
    }

    player.jailTurns += 1;
    this.recordEvent(state, "jail_roll_failed", player.playerId, {
      jailTurns: player.jailTurns,
    });

    if (player.jailTurns >= 3) {
      if (player.cash < JAIL_FINE) {
        this.handleBankruptcy(state, player, null, JAIL_FINE, "bank");
        return state;
      }

      player.cash -= JAIL_FINE;
      player.inJail = false;
      player.jailTurns = 0;
      this.recordEvent(state, "jail_fine_forced", player.playerId, {
        amount: JAIL_FINE,
      });
      this.movePlayer(state, player, dice.total, { collectGo: true });
      this.resolveTile(state, player, { rollTotal: dice.total, isDouble: false });

      if (!state.pendingAction && !player.bankrupt && state.status === "in_progress") {
        state.phase = "end_turn";
        state.turn.canEndTurn = true;
      }

      return state;
    }

    this.advanceTurn(state);
    return state;
  }

  resolveTile(state, player, context) {
    const tile = this.getTileByIndex(state, player.position);

    if (!tile) {
      throw new Error("Invalid tile position");
    }

    this.recordEvent(state, "player_landed", player.playerId, {
      tileIndex: tile.index,
      tileName: tile.name,
      tileType: tile.type,
    });

    switch (tile.type) {
      case "property":
      case "railroad":
      case "utility":
        this.resolvePropertyTile(state, player, tile, context);
        break;
      case "tax":
        this.collectPayment(state, player, null, tile.amount, `tax:${tile.name}`);
        if (state.status === "in_progress" && !player.bankrupt) {
          state.phase = "end_turn";
          state.turn.canEndTurn = true;
        }
        break;
      case "chance":
        this.drawChanceCard(state, player, context);
        break;
      case "community_chest":
        this.drawCommunityChestCard(state, player, context);
        break;
      case "goto_jail":
        this.sendPlayerToJail(state, player, "landed_on_goto_jail");
        break;
      default:
        state.phase = "end_turn";
        state.turn.canEndTurn = true;
        break;
    }
  }

  resolvePropertyTile(state, player, tile, context) {
    if (!tile.ownerPlayerId) {
      state.pendingAction = {
        type: "purchase_property",
        playerId: player.playerId,
        tileIndex: tile.index,
        price: tile.price,
      };
      state.phase = "purchase";
      state.turn.canEndTurn = false;
      return;
    }

    if (tile.ownerPlayerId === player.playerId || tile.mortgaged) {
      state.phase = "end_turn";
      state.turn.canEndTurn = true;
      return;
    }

    const owner = this.getPlayerById(state, tile.ownerPlayerId);
    const rent = this.calculateRent(state, tile, owner, context.rollTotal);
    this.collectPayment(state, player, owner, rent, `rent:${tile.name}`);

    if (state.status === "in_progress" && !player.bankrupt) {
      state.phase = "end_turn";
      state.turn.canEndTurn = true;
    }
  }

  drawChanceCard(state, player, context) {
    const card = this.drawCard(state.decks.chance, state.decks.discardedChance);
    this.recordEvent(state, "chance_drawn", player.playerId, {
      cardId: card.id,
      description: card.description,
    });
    this.applyCard(state, player, card, context);
    state.decks.discardedChance.push(card);
  }

  drawCommunityChestCard(state, player, context) {
    const card = this.drawCard(
      state.decks.communityChest,
      state.decks.discardedCommunityChest
    );
    this.recordEvent(state, "community_chest_drawn", player.playerId, {
      cardId: card.id,
      description: card.description,
    });
    this.applyCard(state, player, card, context);
    state.decks.discardedCommunityChest.push(card);
  }

  applyCard(state, player, card, context) {
    switch (card.type) {
      case "money":
        if (card.amount >= 0) {
          player.cash += card.amount;
        } else {
          this.collectPayment(state, player, null, Math.abs(card.amount), `card:${card.id}`);
        }
        break;
      case "move":
        this.movePlayerTo(state, player, card.targetPosition, {
          collectGo: Boolean(card.collectGo),
        });
        this.resolveTile(state, player, context);
        return;
      case "move_relative":
        this.movePlayer(state, player, card.steps, { collectGo: false });
        this.resolveTile(state, player, context);
        return;
      case "go_to_jail":
        this.sendPlayerToJail(state, player, `card:${card.id}`);
        break;
      default:
        break;
    }

    if (state.status === "in_progress" && !player.bankrupt && !state.pendingAction) {
      state.phase = "end_turn";
      state.turn.canEndTurn = true;
    }
  }

  collectPayment(state, payer, receiver, amount, reason) {
    if (amount <= 0 || payer.bankrupt) {
      return;
    }

    if (payer.cash < amount) {
      this.handleBankruptcy(
        state,
        payer,
        receiver,
        amount,
        receiver ? "player" : "bank",
        reason
      );
      return;
    }

    payer.cash -= amount;

    if (receiver) {
      receiver.cash += amount;
    }

    this.recordEvent(state, "payment_completed", payer.playerId, {
      amount,
      receiverPlayerId: receiver?.playerId || null,
      reason,
    });
  }

  handleBankruptcy(state, payer, receiver, amount, creditorType, reason = "bankruptcy") {
    payer.bankrupt = true;
    payer.cash = 0;
    payer.inJail = false;
    payer.jailTurns = 0;

    const tiles = state.board.tiles.filter((tile) => tile.ownerPlayerId === payer.playerId);

    for (const tile of tiles) {
      if (receiver) {
        tile.ownerPlayerId = receiver.playerId;
        receiver.properties.push(tile.index);
      } else {
        tile.ownerPlayerId = null;
      }
    }

    payer.properties = [];

    this.recordEvent(state, "player_bankrupt", payer.playerId, {
      amountOwed: amount,
      creditorType,
      receiverPlayerId: receiver?.playerId || null,
      reason,
    });

    this.evaluateWinCondition(state);

    if (state.status === "finished") {
      return;
    }

    state.pendingAction = null;

    if (payer.playerId === state.turn.currentPlayerId) {
      this.advanceTurn(state);
    }
  }

  evaluateWinCondition(state) {
    const activePlayers = state.players.filter((player) => !player.bankrupt);

    if (activePlayers.length === 1) {
      state.status = "finished";
      state.phase = "finished";
      state.winnerPlayerId = activePlayers[0].playerId;
      state.turn.canRoll = false;
      state.turn.canEndTurn = false;
      this.recordEvent(state, "game_finished", activePlayers[0].playerId, {
        winnerPlayerId: activePlayers[0].playerId,
      });
    }
  }

  sendPlayerToJail(state, player, reason) {
    player.position = JAIL_POSITION;
    player.inJail = true;
    player.jailTurns = 0;
    state.pendingAction = null;
    state.phase = "end_turn";
    state.turn.canEndTurn = false;
    state.turn.canRoll = false;
    state.turn.rolledDoublesCount = 0;
    state.turn.extraTurnPending = false;

    this.recordEvent(state, "player_sent_to_jail", player.playerId, { reason });
  }

  advanceTurn(state) {
    if (state.status === "finished") {
      return;
    }

    state.pendingAction = null;
    state.turn.rolledDoublesCount = 0;
    state.turn.extraTurnPending = false;
    state.turn.canRoll = true;
    state.turn.canEndTurn = false;
    state.phase = "roll";

    const currentIndex = state.turn.turnOrder.indexOf(state.turn.currentPlayerId);
    let nextIndex = currentIndex;

    do {
      nextIndex = (nextIndex + 1) % state.turn.turnOrder.length;
    } while (
      state.players.find((player) => player.playerId === state.turn.turnOrder[nextIndex])?.bankrupt
    );

    if (nextIndex <= currentIndex) {
      state.turn.roundNumber += 1;
    }

    state.turn.turnNumber += 1;
    state.turn.currentPlayerId = state.turn.turnOrder[nextIndex];

    this.recordEvent(state, "turn_started", state.turn.currentPlayerId, {
      turnNumber: state.turn.turnNumber,
      roundNumber: state.turn.roundNumber,
    });
  }

  movePlayer(state, player, steps, options = {}) {
    const totalTiles = state.board.totalTiles;
    const previousPosition = player.position;
    let nextPosition = previousPosition + steps;

    while (nextPosition < 0) {
      nextPosition += totalTiles;
    }

    if (options.collectGo !== false && nextPosition >= totalTiles) {
      player.cash += GO_SALARY;
      this.recordEvent(state, "passed_go", player.playerId, {
        amount: GO_SALARY,
      });
    }

    player.position = nextPosition % totalTiles;

    this.recordEvent(state, "player_moved", player.playerId, {
      from: previousPosition,
      to: player.position,
      steps,
    });
  }

  movePlayerTo(state, player, targetPosition, options = {}) {
    const previousPosition = player.position;

    if (options.collectGo && targetPosition < previousPosition) {
      player.cash += GO_SALARY;
      this.recordEvent(state, "passed_go", player.playerId, {
        amount: GO_SALARY,
      });
    }

    player.position = targetPosition;

    this.recordEvent(state, "player_moved", player.playerId, {
      from: previousPosition,
      to: player.position,
      steps: null,
    });
  }

  calculateRent(state, tile, owner, rollTotal) {
    if (tile.type === "railroad") {
      const railroadsOwned = state.board.tiles.filter(
        (entry) => entry.type === "railroad" && entry.ownerPlayerId === owner.playerId
      ).length;

      return 25 * Math.pow(2, railroadsOwned - 1);
    }

    if (tile.type === "utility") {
      const utilitiesOwned = state.board.tiles.filter(
        (entry) => entry.type === "utility" && entry.ownerPlayerId === owner.playerId
      ).length;

      return rollTotal * (utilitiesOwned === 2 ? 10 : 4);
    }

    return tile.rent?.[0] || 0;
  }

  drawCard(deck, discardPile) {
    if (deck.length === 0) {
      deck.push(...discardPile.splice(0, discardPile.length));
    }

    return deck.shift();
  }

  getTileByIndex(state, tileIndex) {
    return state.board.tiles.find((tile) => tile.index === tileIndex);
  }

  getPlayerById(state, playerId) {
    return state.players.find((player) => player.playerId === playerId);
  }

  isPurchasableTile(tile) {
    return ["property", "railroad", "utility"].includes(tile.type);
  }

  randomDie() {
    return Math.floor(Math.random() * 6) + 1;
  }

  prepareNextDecisionAfterPurchase(state, player) {
    if (state.status !== "in_progress" || player.bankrupt || player.inJail) {
      return;
    }

    if (state.turn.extraTurnPending) {
      state.phase = "roll";
      state.turn.canRoll = true;
      state.turn.canEndTurn = false;
      this.recordEvent(state, "extra_turn_awarded", player.playerId, {});
      return;
    }

    state.phase = "end_turn";
    state.turn.canEndTurn = true;
  }

  recordEvent(state, type, actorPlayerId, payload) {
    state.lastAction = {
      type,
      at: new Date().toISOString(),
      actorPlayerId,
      payload,
    };
    state.eventLog.push(state.lastAction);
  }
}

module.exports = new GameService();
