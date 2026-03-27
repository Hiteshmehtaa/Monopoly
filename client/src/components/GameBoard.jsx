import { motion } from "framer-motion";
import { boardTiles } from "../data/boardData";

const CORNER = 11.2;
const EDGE = (100 - CORNER * 2) / 9;

function getTileFrame(index) {
  if (index === 0) {
    return { left: 100 - CORNER, top: 100 - CORNER, width: CORNER, height: CORNER };
  }
  if (index > 0 && index < 10) {
    return {
      left: 100 - CORNER - EDGE * index,
      top: 100 - CORNER,
      width: EDGE,
      height: CORNER,
    };
  }
  if (index === 10) {
    return { left: 0, top: 100 - CORNER, width: CORNER, height: CORNER };
  }
  if (index > 10 && index < 20) {
    return {
      left: 0,
      top: 100 - CORNER - EDGE * (index - 10),
      width: CORNER,
      height: EDGE,
    };
  }
  if (index === 20) {
    return { left: 0, top: 0, width: CORNER, height: CORNER };
  }
  if (index > 20 && index < 30) {
    return {
      left: CORNER + EDGE * (index - 21),
      top: 0,
      width: EDGE,
      height: CORNER,
    };
  }
  if (index === 30) {
    return { left: 100 - CORNER, top: 0, width: CORNER, height: CORNER };
  }

  return {
    left: 100 - CORNER,
    top: CORNER + EDGE * (index - 31),
    width: CORNER,
    height: EDGE,
  };
}

function getDisplayPosition(position) {
  return (position + 20) % 40;
}

function getTokenPosition(index, seat = 0) {
  const frame = getTileFrame(getDisplayPosition(index));
  const offsets = [
    { x: 16, y: 16 },
    { x: 40, y: 16 },
    { x: 16, y: 40 },
    { x: 40, y: 40 },
  ];
  const offset = offsets[seat % offsets.length];

  return {
    left: `calc(${frame.left}% + ${offset.x}px)`,
    top: `calc(${frame.top}% + ${offset.y}px)`,
  };
}

function getFlagPlacement(edge) {
  if (edge === "top") {
    return "left-1/2 -bottom-[13px] -translate-x-1/2";
  }
  if (edge === "bottom") {
    return "left-1/2 -top-[13px] -translate-x-1/2";
  }
  if (edge === "left") {
    return "right-[-11px] top-1/2 -translate-y-1/2 rotate-90";
  }
  return "left-[-11px] top-1/2 -translate-y-1/2 -rotate-90";
}

function PricePill({ price, className = "", style }) {
  if (!price) {
    return null;
  }

  return (
    <span
      className={[
        "inline-flex rounded-md bg-black/18 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-white/84 backdrop-blur-[2px]",
        className,
      ].join(" ")}
      style={style}
    >
      ${price}
    </span>
  );
}

function CornerContent({ tile }) {
  return (
    <div className="relative z-10 flex h-full flex-col items-center justify-center px-3 py-3 text-center">
      <span className="text-[32px] leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.26)]">
        {tile.flag}
      </span>
      <p className="mt-3 text-[11px] font-semibold leading-[1.05] text-white/92">
        {tile.shortName || tile.name}
      </p>
    </div>
  );
}

function HorizontalTileContent({ tile, owner }) {
  const isTop = tile.edge === "top";
  const pricePosition = isTop
    ? "left-1/2 top-2 -translate-x-1/2"
    : "left-1/2 bottom-2 -translate-x-1/2";
  const contentPosition = isTop
    ? "inset-x-2 top-[30px] bottom-4"
    : "inset-x-2 top-4 bottom-[30px]";

  return (
    <div className="relative z-10 h-full px-2 py-2">
      <PricePill price={tile.price} className={`absolute ${pricePosition}`} />
      {owner ? (
        <span
          className="absolute right-2 top-2 h-4 w-4 rounded-full border border-white/16"
          style={{ backgroundColor: owner.color }}
        />
      ) : null}

      <div className={`absolute ${contentPosition} flex items-center justify-center text-center`}>
        <p className="max-w-[90%] text-[10px] font-semibold leading-[1.04] tracking-[-0.02em] text-white/92">
          {tile.shortName || tile.name}
        </p>
      </div>
    </div>
  );
}

function VerticalTileContent({ tile }) {
  const isLeft = tile.edge === "left";
  const pricePosition = isLeft
    ? "left-[2px] top-1/2"
    : "right-[8px] top-1/2";
  const priceStyle = {
    transform: isLeft ? "translateY(-50%) rotate(-90deg)" : "translateY(-50%) rotate(90deg)",
    transformOrigin: "center",
  };
  const textWrapPosition = isLeft ? "left-[46%]" : "left-[46%]";
  const textWidth = "w-[78px]";
  const translate = isLeft
    ? "translate(-50%, -50%) rotate(90deg)"
    : "translate(-50%, -50%) rotate(-90deg)";

  return (
    <div className="relative z-10 h-full px-2 py-2">
      <PricePill price={tile.price} className={`absolute ${pricePosition}`} style={priceStyle} />
      <div className={`absolute top-1/2 ${textWrapPosition} flex ${textWidth} items-center justify-center`}>
        <p
          className="w-full text-center whitespace-nowrap text-[10px] font-semibold leading-none tracking-[-0.02em] text-white/92"
          style={{ transform: translate }}
        >
          {tile.shortName || tile.name}
        </p>
      </div>
    </div>
  );
}

function Tile({ tile, owner, onSelect, isActive }) {
  const frame = getTileFrame(tile.index);
  const isCorner = tile.index % 10 === 0;
  const isVertical = tile.edge === "left" || tile.edge === "right";

  return (
    <button
      type="button"
      onClick={() => onSelect(tile)}
      className={[
        "absolute overflow-visible border text-left transition backdrop-blur-[6px]",
        isCorner ? "rounded-[1.05rem]" : "rounded-[0.88rem]",
        isActive
          ? "border-fuchsia-300/28 shadow-[0_0_0_1px_rgba(244,114,182,0.12),0_14px_30px_rgba(0,0,0,0.2)]"
          : "border-white/6 hover:border-white/10",
      ].join(" ")}
      style={{
        left: `${frame.left}%`,
        top: `${frame.top}%`,
        width: `${frame.width}%`,
        height: `${frame.height}%`,
        background:
          "linear-gradient(180deg, rgba(102,99,144,0.78), rgba(76,58,113,0.82))",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.05), inset 0 -10px 20px rgba(0,0,0,0.1)",
      }}
    >
      <div className="absolute inset-0 rounded-inherit bg-[radial-gradient(circle_at_28%_16%,rgba(255,255,255,0.08),transparent_36%)]" />
      <div className="absolute inset-0 rounded-inherit bg-[linear-gradient(180deg,rgba(255,255,255,0.02),transparent_34%,rgba(12,9,18,0.12))]" />

      {!isCorner && tile.flag ? (
        <span
          className={`absolute z-20 text-[25px] leading-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.24)] ${getFlagPlacement(tile.edge)}`}
        >
          {tile.flag}
        </span>
      ) : null}

      {isCorner ? (
        <CornerContent tile={tile} />
      ) : isVertical ? (
        <VerticalTileContent tile={tile} />
      ) : (
        <HorizontalTileContent tile={tile} owner={owner} />
      )}
    </button>
  );
}

function Token({ player, seat, isCurrentTurn }) {
  return (
    <motion.div
      animate={getTokenPosition(player.position, seat)}
      transition={{ type: "spring", stiffness: 180, damping: 22 }}
      className="absolute z-20"
    >
      <motion.div
        animate={isCurrentTurn ? { y: [0, -4, 0], scale: [1, 1.05, 1] } : { y: 0, scale: 1 }}
        transition={{ duration: 1.5, repeat: isCurrentTurn ? Infinity : 0 }}
        className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/18 shadow-[0_14px_22px_rgba(0,0,0,0.28)]"
        style={{
          background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.98), ${player.color})`,
        }}
      >
        <span className="text-sm font-black text-slate-950">{player.username.slice(0, 1)}</span>
      </motion.div>
    </motion.div>
  );
}

function CenterStage({ dice, currentPlayerName }) {
  return (
    <div
      className="absolute rounded-[1.45rem] bg-[radial-gradient(circle_at_50%_18%,rgba(76,58,119,0.12),transparent_30%),#17111f] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
      style={{ inset: "12.1%" }}
    >
      <div className="absolute inset-[2.2%] rounded-[1.24rem] border border-white/4" />
      <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        <div className="flex items-center gap-8">
          {dice.map((value, index) => (
            <motion.div
              key={`${index}-${value}`}
              initial={{ rotate: -8, scale: 0.95 }}
              animate={{ rotate: 0, scale: 1 }}
              className="flex h-28 w-28 items-center justify-center rounded-[1.7rem] border border-black/5 bg-[radial-gradient(circle_at_30%_25%,#ffffff,#ececec_60%,#cbcbcf)] text-4xl font-black text-slate-950 shadow-[0_18px_34px_rgba(0,0,0,0.27)]"
            >
              {value}
            </motion.div>
          ))}
        </div>

        <p className="mt-9 text-[18px] font-medium text-white/86">
          Waiting for <span className="font-semibold text-white">{currentPlayerName}</span> to play...
        </p>
        <p className="mt-4 text-[10px] uppercase tracking-[0.28em] text-white/18">bakchod</p>
      </div>
    </div>
  );
}

function PurchaseActionCard({ tile, price, onBuy, onEndTurn, busy }) {
  if (!tile) {
    return null;
  }

  return (
    <div className="absolute right-6 top-6 z-30 w-[280px] rounded-[1.1rem] border border-cyan-200/15 bg-[#0f1630]/92 p-4 shadow-[0_16px_38px_rgba(0,0,0,0.45)] backdrop-blur-sm">
      <p className="text-[10px] uppercase tracking-[0.22em] text-cyan-200/65">Property</p>
      <h4 className="mt-2 text-xl font-semibold text-white">{tile.name}</h4>
      <p className="mt-1 text-sm text-white/65">Price ${price}</p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onBuy}
          disabled={busy}
          className="rounded-[0.75rem] bg-[linear-gradient(135deg,#34d399,#14b8a6)] px-3 py-2 text-sm font-semibold uppercase tracking-[0.12em] text-slate-950 disabled:opacity-45"
        >
          Buy
        </button>
        <button
          type="button"
          onClick={onEndTurn}
          disabled={busy}
          className="rounded-[0.75rem] border border-white/12 bg-white/6 px-3 py-2 text-sm font-semibold uppercase tracking-[0.12em] text-white disabled:opacity-45"
        >
          End turn
        </button>
      </div>
    </div>
  );
}

function GameBoard({
  players,
  selectedTile,
  onSelectTile,
  currentPlayerId,
  currentPlayerName,
  dice,
  purchaseTile,
  purchasePrice,
  onBuyProperty,
  onEndTurnFromPurchase,
  purchaseBusy,
}) {
  const ownersByTile = players.reduce((acc, player) => {
    player.properties.forEach((tileIndex) => {
      acc[getDisplayPosition(tileIndex)] = player;
    });
    return acc;
  }, {});

  return (
    <div className="relative h-full w-full rounded-[1.65rem] border border-white/6 bg-[linear-gradient(180deg,#1a1227_0%,#17111f_100%)] p-[8px] shadow-[0_28px_60px_rgba(0,0,0,0.38)]">
      <div className="absolute inset-0 rounded-[1.65rem] bg-[radial-gradient(circle_at_top,rgba(147,117,255,0.05),transparent_20%)]" />
      <div className="absolute inset-0 rounded-[1.65rem] border border-white/4" />

      {boardTiles.map((tile) => (
        <Tile
          key={tile.index}
          tile={tile}
          owner={ownersByTile[tile.index]}
          onSelect={onSelectTile}
          isActive={selectedTile?.index === tile.index}
        />
      ))}

      <CenterStage dice={dice} currentPlayerName={currentPlayerName} />

      <PurchaseActionCard
        tile={purchaseTile}
        price={purchasePrice}
        onBuy={onBuyProperty}
        onEndTurn={onEndTurnFromPurchase}
        busy={purchaseBusy}
      />

      {players.map((player, seat) => (
        <Token
          key={player.id}
          player={player}
          seat={seat}
          isCurrentTurn={player.id === currentPlayerId}
        />
      ))}
    </div>
  );
}

export default GameBoard;
