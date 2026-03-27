function JoinRoomPanel({
  username,
  roomCode,
  useFreshIdentity,
  onUsernameChange,
  onRoomCodeChange,
  onUseFreshIdentityChange,
  onCreateRoom,
  onJoinRoom,
  connecting,
  error,
}) {
  return (
    <div className="mx-auto flex h-screen max-w-5xl items-center justify-center px-6">
      <div className="grid w-full gap-0 overflow-hidden rounded-[2rem] bg-[#1e1530] shadow-[0_40px_120px_rgba(0,0,0,0.45)] lg:grid-cols-[1.1fr_0.9fr]">
        <div className="bg-[radial-gradient(circle_at_top_left,rgba(111,76,255,0.22),transparent_35%),linear-gradient(180deg,#2e2151,#24183f)] p-10">
          <p className="text-[11px] uppercase tracking-[0.35em] text-[#c6b0ff]">
            Multiplayer Room
          </p>
          <h1 className="mt-5 text-6xl font-black tracking-tight text-white">
            BAKCHOD
          </h1>
          <p className="mt-5 max-w-md text-lg leading-8 text-white/65">
            Join a live room with realtime turns, synced dice, property actions,
            and chat.
          </p>
        </div>

        <div className="p-10">
          <div className="grid gap-5">
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.18em] text-white/38">
                Player name
              </span>
              <input
                value={username}
                onChange={(event) => onUsernameChange(event.target.value)}
                className="rounded-[1.2rem] bg-white/5 px-5 py-4 text-white outline-none placeholder:text-white/25"
                placeholder="Sophia"
              />
            </label>

            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.18em] text-white/38">
                Room code
              </span>
              <input
                value={roomCode}
                onChange={(event) => onRoomCodeChange(event.target.value.toUpperCase())}
                className="rounded-[1.2rem] bg-white/5 px-5 py-4 text-white outline-none placeholder:text-white/25"
                placeholder="E7819D"
              />
            </label>

            <label className="flex items-center gap-3 rounded-[1rem] border border-white/8 bg-white/[0.03] px-4 py-3">
              <input
                type="checkbox"
                checked={useFreshIdentity}
                onChange={(event) => onUseFreshIdentityChange(event.target.checked)}
                className="h-4 w-4 accent-[#7a5af8]"
              />
              <span className="text-sm text-white/75">Join as a new player in this tab</span>
            </label>
          </div>

          {error ? (
            <div className="mt-5 rounded-[1.1rem] bg-[#4a2231] px-4 py-3 text-sm text-white/90">
              {error}
            </div>
          ) : null}

          <div className="mt-7 grid gap-3">
            <button
              type="button"
              onClick={onCreateRoom}
              disabled={connecting}
              className="rounded-[1.2rem] bg-[#7a5af8] px-5 py-4 text-lg font-semibold text-white disabled:opacity-50"
            >
              {connecting ? "Connecting..." : "Create Room"}
            </button>
            <button
              type="button"
              onClick={onJoinRoom}
              disabled={connecting}
              className="rounded-[1.2rem] bg-white/6 px-5 py-4 text-lg font-semibold text-white disabled:opacity-50"
            >
              Join Room
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default JoinRoomPanel;
