function GameHeader({ roomCode, currentPlayer, lastAction }) {
  return (
    <div className="flex flex-col gap-4 rounded-[1.75rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] px-5 py-4 shadow-[0_18px_60px_rgba(0,0,0,0.28)] lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-[1.2rem] bg-[linear-gradient(135deg,#d7b56d,#8f6a2f)] text-lg font-black text-slate-950">
          M
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.32em] text-[#d8bb7a]">
            Executive Table
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Monopoly Live
          </h1>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[520px]">
        <div className="rounded-[1.2rem] border border-white/10 bg-black/20 px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Room</p>
          <p className="mt-1 text-base font-semibold text-white">{roomCode}</p>
        </div>
        <div className="rounded-[1.2rem] border border-white/10 bg-black/20 px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Turn</p>
          <p className="mt-1 truncate text-base font-semibold text-white">
            {currentPlayer.username}
          </p>
        </div>
        <div className="rounded-[1.2rem] border border-white/10 bg-black/20 px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Last Event</p>
          <p className="mt-1 line-clamp-1 text-sm font-medium text-white/80">{lastAction}</p>
        </div>
      </div>
    </div>
  );
}

export default GameHeader;
