import { motion } from "framer-motion";

function PlayerPanel({ player, isCurrentTurn }) {
  return (
    <motion.div
      layout
      className={`rounded-[1.1rem] border p-3 ${
        isCurrentTurn
          ? "border-emerald-300/35 bg-[linear-gradient(180deg,rgba(16,185,129,0.16),rgba(16,185,129,0.04))] shadow-[0_18px_40px_rgba(16,185,129,0.12)]"
          : "border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.02))]"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-[0.9rem] text-sm font-black text-slate-950"
            style={{
              background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.96), ${player.color})`,
            }}
          >
            {player.username.slice(0, 1)}
          </div>
          <div>
            <p className="text-sm font-semibold text-white">{player.username}</p>
            <p className="text-[11px] uppercase tracking-[0.18em] text-white/40">
              {isCurrentTurn ? "On turn" : "In room"}
            </p>
          </div>
        </div>
        <div
          className={`h-2.5 w-2.5 rounded-full ${
            player.connected ? "bg-emerald-400" : "bg-rose-400"
          }`}
        />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-[0.9rem] bg-black/20 p-2.5">
          <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">Cash</p>
          <p className="mt-1.5 text-sm font-semibold text-white">${player.cash}</p>
        </div>
        <div className="rounded-[0.9rem] bg-black/20 p-2.5">
          <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">Tile</p>
          <p className="mt-1.5 text-sm font-semibold text-white">{player.position}</p>
        </div>
        <div className="rounded-[0.9rem] bg-black/20 p-2.5">
          <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">Assets</p>
          <p className="mt-1.5 text-sm font-semibold text-white">
            {player.properties.length}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

export default PlayerPanel;
