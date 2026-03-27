import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import GameBoard from "../components/GameBoard";
import GameChat from "../components/GameChat";
import DicePanel from "../components/DicePanel";
import JoinRoomPanel from "../components/JoinRoomPanel";
import { boardTiles } from "../data/boardData";
import {
  connectSocket,
  emitWithAck,
  getSessionId,
  socket,
} from "../services/socket";

const playerColors = ["#34d399", "#f97316", "#60a5fa", "#f472b6"];
const PLAYER_NAME_KEY = "monopoly-player-name";

function toDisplayTileIndex(gameTileIndex) {
  return (Number(gameTileIndex) + 20) % 40;
}

function getStoredPlayerName() {
  try {
    return (
      window.sessionStorage.getItem(PLAYER_NAME_KEY) ||
      window.localStorage.getItem(PLAYER_NAME_KEY) ||
      ""
    );
  } catch {
    return "";
  }
}

function persistPlayerName(name) {
  try {
    window.sessionStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {
    // no-op for restricted storage environments
  }
}

function shouldIgnoreRoomError(message = "") {
  return /already assigned to an active room/i.test(message);
}

function ShellPanel({ eyebrow, title, action, children, className = "" }) {
  return (
    <div
      className={[
        "rounded-[1.35rem] border border-white/6 bg-[#26193a]/88 p-4 shadow-[0_18px_36px_rgba(0,0,0,0.22)] backdrop-blur-sm",
        className,
      ].join(" ")}
    >
      {eyebrow || title || action ? (
        <div className="flex items-start justify-between gap-3">
          <div>
            {eyebrow ? (
              <p className="text-[11px] uppercase tracking-[0.24em] text-white/28">{eyebrow}</p>
            ) : null}
            {title ? <h3 className="mt-2 text-[1.1rem] font-semibold text-white">{title}</h3> : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className={eyebrow || title || action ? "mt-4" : ""}>{children}</div>
    </div>
  );
}

function PlayersPanel({ players, currentPlayerId }) {
  return (
    <ShellPanel
      eyebrow="Players"
      title="At the table"
      action={
        <div className="rounded-full border border-white/8 bg-white/5 px-3 py-1 text-xs font-medium text-white/55">
          {players.length}/4
        </div>
      }
    >
      <div className="space-y-3">
        {players.map((player) => {
          const isActive = player.id === currentPlayerId;

          return (
            <div
              key={player.id}
              className={[
                "flex items-center gap-3 rounded-[1rem] border px-3 py-3",
                isActive
                  ? "border-emerald-300/18 bg-emerald-400/[0.05]"
                  : "border-white/5 bg-white/[0.03]",
              ].join(" ")}
            >
              <div
                className="grid h-11 w-11 place-items-center rounded-full text-sm font-black text-slate-950"
                style={{
                  background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.98), ${player.color})`,
                }}
              >
                {player.username.slice(0, 1)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[15px] font-semibold text-white">{player.username}</p>
                  {isActive ? <span className="text-xs text-emerald-300">turn</span> : null}
                  {player.inJail ? <span className="text-xs text-amber-300">jail</span> : null}
                </div>
                <p className="mt-1 text-sm text-white/48">${player.cash.toLocaleString()}</p>
              </div>

              <div className="text-right">
                <p className="text-[11px] uppercase tracking-[0.18em] text-white/22">Tile</p>
                <p className="mt-1 text-sm font-medium text-white/72">{player.position}</p>
              </div>
            </div>
          );
        })}
      </div>
    </ShellPanel>
  );
}

function SettingsPanel({ roomCode }) {
  return (
    <ShellPanel
      eyebrow="Room"
      title="Game settings"
      action={
        <div className="rounded-full border border-white/8 bg-white/5 px-3 py-1 text-xs font-medium text-white/55">
          {roomCode}
        </div>
      }
    >
      <div className="space-y-5 text-white/80">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[15px] font-medium text-white">Maximum players</p>
            <p className="mt-1 text-sm text-white/42">Room capacity</p>
          </div>
          <div className="rounded-xl bg-white/6 px-4 py-2 text-base text-white/85">4</div>
        </div>

        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[15px] font-medium text-white">Private room</p>
            <p className="mt-1 text-sm text-white/42">Access with code {roomCode}</p>
          </div>
          <div className="h-8 w-14 rounded-full bg-[#43305f] p-1">
            <div className="h-6 w-6 rounded-full bg-white/80" />
          </div>
        </div>

        <div className="border-t border-white/8 pt-4">
          <p className="text-[15px] font-medium text-white">Gameplay rules</p>
          <p className="mt-2 text-sm leading-6 text-white/52">
            x2 rent on full sets, realtime turns, live dice sync, and property actions
            controlled by the server.
          </p>
        </div>
      </div>
    </ShellPanel>
  );
}

function HomePage() {
  const [username, setUsername] = useState(getStoredPlayerName);
  const [useFreshIdentity, setUseFreshIdentity] = useState(true);
  const [roomCode, setRoomCode] = useState("");
  const [room, setRoom] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [selectedTile, setSelectedTile] = useState(null);
  const [dice, setDice] = useState([1, 1]);
  const [rolling, setRolling] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [purchaseBusy, setPurchaseBusy] = useState(false);
  const [error, setError] = useState("");
  const [identity, setIdentity] = useState(null);

  useEffect(() => {
    function handleConnectionReady(payload) {
      setIdentity(payload.identity);

      if (payload.restoredRoomId) {
        emitWithAck("room:sync", { roomId: payload.restoredRoomId })
          .then((response) => {
            setRoom(response.room);
            setGameState(response.gameState);
          })
          .catch(() => {});
      }
    }

    function handleRoomState(nextRoom) {
      setRoom(nextRoom);
      setGameState(nextRoom.gameState || null);
    }

    function handleGameState(payload) {
      setGameState(payload.gameState);
    }

    function handleGameEvent(event) {
      if (event?.type === "dice_rolled") {
        setDice([event.payload?.die1 || 1, event.payload?.die2 || 1]);
        setRolling(false);
      }
    }

    function handleGameError(payload) {
      setRolling(false);
      const nextMessage = payload.message || "Something went wrong";

      if (shouldIgnoreRoomError(nextMessage)) {
        return;
      }

      setError(nextMessage);
    }

    socket.on("connection:ready", handleConnectionReady);
    socket.on("room:state", handleRoomState);
    socket.on("game:state", handleGameState);
    socket.on("game:event", handleGameEvent);
    socket.on("game:error", handleGameError);

    return () => {
      socket.off("connection:ready", handleConnectionReady);
      socket.off("room:state", handleRoomState);
      socket.off("game:state", handleGameState);
      socket.off("game:event", handleGameEvent);
      socket.off("game:error", handleGameError);
    };
  }, []);

  const players = useMemo(() => {
    if (!room) {
      return [];
    }

    return room.players.map((player, index) => {
      const livePlayer = gameState?.players?.find(
        (entry) => entry.playerId === player.id
      );

      return {
        id: player.id,
        userId: player.userId,
        username: player.username,
        color: playerColors[index % playerColors.length],
        cash: livePlayer?.cash ?? 1500,
        position: livePlayer?.position ?? 0,
        connected: player.connected,
        properties: livePlayer?.properties ?? [],
        inJail: livePlayer?.inJail ?? false,
      };
    });
  }, [room, gameState]);

  const currentPlayer = useMemo(() => {
    if (!gameState?.turn?.currentPlayerId) {
      return players[0] || null;
    }

    return (
      players.find((player) => player.id === gameState.turn.currentPlayerId) ||
      players[0] ||
      null
    );
  }, [players, gameState]);

  const currentUserId = identity?.userId || getSessionId();
  const activePlayer = players.find((player) => player.userId === currentUserId) || null;
  const isHost =
    room && activePlayer ? room.hostPlayerId === activePlayer.id : false;
  const pendingPurchase =
    gameState?.pendingAction?.type === "purchase_property"
      ? gameState.pendingAction
      : null;
  const purchaseTile = pendingPurchase
    ? boardTiles[toDisplayTileIndex(pendingPurchase.tileIndex)]
    : null;
  const canUsePurchaseCard =
    Boolean(pendingPurchase) && currentPlayer?.userId === currentUserId;
  const canRoll =
    Boolean(gameState) &&
    room?.status === "in_progress" &&
    currentPlayer?.userId === currentUserId &&
    gameState.turn?.canRoll;
  const canEndTurn =
    Boolean(gameState) &&
    currentPlayer?.userId === currentUserId &&
    gameState.turn?.canEndTurn;
  const canStartGame =
    room?.status === "waiting" && isHost && room.players.length >= 2;
  const canPayJailFine =
    Boolean(activePlayer) &&
    Boolean(gameState) &&
    currentPlayer?.userId === currentUserId &&
    activePlayer.inJail;

  const chatMessages = room?.chatMessages || [];

  async function connectAndPersistName(options = {}) {
    const trimmedName = username.trim();
    const { forceNewIdentity = false } = options;

    if (!trimmedName) {
      throw new Error("Enter a player name first");
    }

    persistPlayerName(trimmedName);
    await connectSocket(trimmedName, { forceNewIdentity });
  }

  async function handleCreateRoom() {
    try {
      setConnecting(true);
      setError("");
      await connectAndPersistName({ forceNewIdentity: useFreshIdentity });
      const response = await emitWithAck("room:create", {});
      setRoom(response.room);
      setGameState(response.room.gameState || null);
      setRoomCode(response.room.code);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setConnecting(false);
    }
  }

  async function handleJoinRoom() {
    try {
      setConnecting(true);
      setError("");
      await connectAndPersistName({ forceNewIdentity: useFreshIdentity });
      const response = await emitWithAck("room:join", { roomId: roomCode.trim() });
      setRoom(response.room);
      setGameState(response.room.gameState || null);
      setRoomCode(response.room.code);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setConnecting(false);
    }
  }

  async function handleStartGame() {
    try {
      setError("");
      await emitWithAck("game:start", { roomId: room.id });
    } catch (nextError) {
      setError(nextError.message);
    }
  }

  async function handleRoll() {
    if (!room || rolling) {
      return;
    }

    try {
      setError("");
      setRolling(true);
      await emitWithAck("game:roll_dice", { roomId: room.id });
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      // Some roll flows emit a final event type different from "dice_rolled".
      // Always release the local rolling lock after ack completes.
      setRolling(false);
    }
  }

  async function handleEndTurn() {
    try {
      setError("");
      await emitWithAck("game:end_turn", { roomId: room.id });
    } catch (nextError) {
      setError(nextError.message);
    }
  }

  async function handlePayJailFine() {
    try {
      setError("");
      await emitWithAck("game:pay_jail_fine", { roomId: room.id });
    } catch (nextError) {
      setError(nextError.message);
    }
  }

  async function handleBuyProperty() {
    try {
      setPurchaseBusy(true);
      setError("");
      await emitWithAck("game:buy_property", { roomId: room.id });
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setPurchaseBusy(false);
    }
  }

  async function handlePurchaseEndTurn() {
    try {
      setPurchaseBusy(true);
      setError("");

      const skipResponse = await emitWithAck("game:skip_property", { roomId: room.id });

      if (skipResponse?.gameState?.turn?.canEndTurn) {
        await emitWithAck("game:end_turn", { roomId: room.id });
      } else {
        setError("You have an extra roll, so you cannot end turn yet.");
      }
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setPurchaseBusy(false);
    }
  }

  async function handleSkipProperty() {
    try {
      setError("");
      await emitWithAck("game:skip_property", { roomId: room.id });
      setSelectedTile(null);
    } catch (nextError) {
      setError(nextError.message);
    }
  }

  async function handleSendChat() {
    if (!chatInput.trim() || !room) {
      return;
    }

    try {
      setError("");
      await emitWithAck("room:chat_send", {
        roomId: room.id,
        text: chatInput,
      });
      setChatInput("");
    } catch (nextError) {
      setError(nextError.message);
    }
  }

  async function handleCopyRoomLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/room/${room.code}`);
    } catch {
      setError("Couldn't copy room link");
    }
  }

  if (!room) {
    return (
      <section className="min-h-screen bg-[#170f24]">
        <JoinRoomPanel
          username={username}
          roomCode={roomCode}
          useFreshIdentity={useFreshIdentity}
          onUsernameChange={setUsername}
          onRoomCodeChange={setRoomCode}
          onUseFreshIdentityChange={setUseFreshIdentity}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          connecting={connecting}
          error={error}
        />
      </section>
    );
  }

  return (
    <section className="h-screen overflow-hidden bg-[#170f24] p-4 text-white">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto grid h-full max-w-[1880px] grid-cols-[270px_minmax(0,1fr)_310px] gap-1"
      >
        <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto pr-1">
          <ShellPanel eyebrow="Realtime board" title="Bakchod" className="px-5 py-4">
            <p className="text-[13px] leading-6 text-white/48">
              Smooth room flow, cleaner controls, and a calmer board-first layout.
            </p>
          </ShellPanel>

          <ShellPanel eyebrow="Invite" title="Share this game">
            <div className="rounded-[1rem] border border-white/6 bg-[#1b1128] px-4 py-3 text-sm leading-6 text-white/78">
              {window.location.origin}/room/{room.code}
            </div>
            <button
              type="button"
              onClick={handleCopyRoomLink}
              className="mt-3 w-full rounded-[1rem] border border-white/8 bg-white/5 px-4 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-white/86 transition hover:bg-white/8"
            >
              Copy room link
            </button>
          </ShellPanel>

          <div className="grid min-h-[220px] flex-1 place-items-center rounded-[1.4rem] border border-white/6 bg-[#211532]/80 text-center text-white/10 shadow-[0_16px_40px_rgba(0,0,0,0.2)]">
            <div>
              <p className="text-3xl font-medium">ad space</p>
            </div>
          </div>

          <div className="min-h-0 flex-[0.95]">
            <GameChat
              messages={chatMessages}
              chatInput={chatInput}
              onChatInputChange={setChatInput}
              onSendChat={handleSendChat}
              disabled={!room}
            />
          </div>
        </div>

        <div className="flex h-full min-h-0 items-center justify-center">
          <div className="aspect-square" style={{ width: "min(100%, calc(100vh - 40px))" }}>
            <GameBoard
              players={players}
              selectedTile={selectedTile}
              onSelectTile={setSelectedTile}
              currentPlayerId={currentPlayer?.id}
              currentPlayerName={currentPlayer?.username || "Player"}
              dice={dice}
              purchaseTile={canUsePurchaseCard ? purchaseTile : null}
              purchasePrice={pendingPurchase?.price || purchaseTile?.price || 0}
              onBuyProperty={handleBuyProperty}
              onEndTurnFromPurchase={handlePurchaseEndTurn}
              purchaseBusy={purchaseBusy}
            />
          </div>
        </div>

        <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto pr-1">
          <PlayersPanel players={players} currentPlayerId={currentPlayer?.id} />

          <DicePanel
            dice={dice}
            onRoll={handleRoll}
            onStartGame={handleStartGame}
            onEndTurn={handleEndTurn}
            onPayJailFine={handlePayJailFine}
            currentPlayer={currentPlayer || { username: "Waiting..." }}
            canRoll={canRoll}
            canStartGame={canStartGame}
            canEndTurn={canEndTurn}
            canPayJailFine={canPayJailFine}
            rolling={rolling}
            roomStatus={room.status}
          />

          <SettingsPanel roomCode={room.code} />
        </div>
      </motion.div>

    </section>
  );
}

export default HomePage;
