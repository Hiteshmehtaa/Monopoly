import { motion } from "framer-motion";

function Die({ value, rolling }) {
  return (
    <motion.div
      animate={
        rolling
          ? { rotate: [0, 8, -8, 0], scale: [1, 1.04, 0.98, 1] }
          : { rotate: 0, scale: 1 }
      }
      transition={{ duration: 0.5 }}
      className="grid h-[60px] w-[60px] place-items-center rounded-[1rem] border border-black/5 bg-[radial-gradient(circle_at_30%_25%,#ffffff,#ececf1_60%,#cfcfd6)] text-3xl font-black text-slate-950 shadow-[0_14px_24px_rgba(0,0,0,0.24)]"
    >
      {value}
    </motion.div>
  );
}

function ActionButton({ children, tone = "default", className = "", ...props }) {
  const tones = {
    default: "border-white/6 bg-white/[0.04] text-white/78 hover:bg-white/[0.07]",
    primary: "border-emerald-300/12 bg-[#2f5967] text-white hover:bg-[#366674]",
    warning: "border-amber-300/10 bg-[#3a2b1f] text-[#d8c48e] hover:bg-[#463224]",
  };

  return (
    <button
      {...props}
      className={[
        "rounded-[0.9rem] border px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] transition disabled:cursor-not-allowed disabled:opacity-35",
        tones[tone],
        className,
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function DicePanel({
  dice,
  onRoll,
  onStartGame,
  onEndTurn,
  onPayJailFine,
  currentPlayer,
  canRoll,
  canStartGame,
  canEndTurn,
  canPayJailFine,
  rolling,
  roomStatus,
}) {
  return (
    <div className="rounded-[1.2rem] border border-white/6 bg-[#26193a]/90 p-4 shadow-[0_16px_32px_rgba(0,0,0,0.2)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-white/28">Turn</p>
          <h3 className="mt-2 text-[1.55rem] font-semibold leading-none text-white">
            {currentPlayer.username}
          </h3>
        </div>
        <div className="rounded-full border border-emerald-300/10 bg-emerald-400/[0.08] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200/90">
          Live
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <Die value={dice[0]} rolling={rolling} />
        <Die value={dice[1]} rolling={rolling} />
      </div>

      <div className="mt-4 grid gap-2">
        <ActionButton type="button" onClick={onRoll} disabled={!canRoll || rolling} tone="primary" className="w-full">
          {roomStatus === "waiting" ? "Waiting" : rolling ? "Rolling" : "Roll dice"}
        </ActionButton>
        <div className="grid grid-cols-2 gap-2">
          <ActionButton type="button" onClick={onStartGame} disabled={!canStartGame}>
            Start
          </ActionButton>
          <ActionButton type="button" onClick={onEndTurn} disabled={!canEndTurn}>
            End turn
          </ActionButton>
        </div>
        <ActionButton type="button" onClick={onPayJailFine} disabled={!canPayJailFine} tone="warning">
          Pay jail fine
        </ActionButton>
      </div>
    </div>
  );
}

export default DicePanel;
