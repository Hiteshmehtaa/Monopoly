import { motion } from "framer-motion";

function GameChat({ messages, chatInput, onChatInputChange, onSendChat, disabled }) {
  return (
    <div className="flex h-full flex-col rounded-[1.4rem] border border-white/6 bg-[#26193a]/90 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.24)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-white/30">Chat</p>
          <h3 className="mt-2 text-xl font-semibold text-white">Table talk</h3>
        </div>
        <div className="rounded-full border border-white/8 bg-white/5 px-3 py-1 text-xs font-medium text-white/55">
          live
        </div>
      </div>

      <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-[1rem] border border-dashed border-white/6 bg-black/10 text-center text-white/28">
            <div>
              <p className="text-base font-medium">No messages yet</p>
              <p className="mt-2 text-sm text-white/20">Room chat will appear here.</p>
            </div>
          </div>
        ) : (
          messages.map((message, index) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className="rounded-[1rem] border border-white/5 bg-white/[0.04] px-4 py-3"
            >
              <p className="text-[11px] uppercase tracking-[0.16em] text-white/32">
                {message.sender}
              </p>
              <p className="mt-1 text-sm leading-6 text-white/76">{message.text}</p>
            </motion.div>
          ))
        )}
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-[1rem] border border-white/6 bg-[#1c1128] p-2 pl-4">
        <input
          value={chatInput}
          onChange={(event) => onChatInputChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              onSendChat();
            }
          }}
          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/24"
          placeholder="Say something..."
        />
        <button
          type="button"
          onClick={onSendChat}
          disabled={disabled}
          className="rounded-[0.9rem] border border-white/8 bg-white/5 px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/88 transition hover:bg-white/8 disabled:opacity-40"
        >
          Send
        </button>
      </div>
    </div>
  );
}

export default GameChat;
