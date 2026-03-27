import { AnimatePresence, motion } from "framer-motion";

function PropertyPopup({
  tile,
  owner,
  onClose,
  actionLabel,
  secondaryLabel,
  onAction,
  onSecondaryAction,
  disabled,
}) {
  return (
    <AnimatePresence>
      {tile ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(10,14,26,0.98),rgba(8,10,18,0.96))] p-6 shadow-[0_35px_100px_rgba(0,0,0,0.65)]"
          >
            <div className={`h-3 w-full rounded-full bg-gradient-to-r ${tile.color}`} />
            <div className="mt-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.24em] text-white/40">
                  {tile.type.replace("_", " ")}
                </p>
                <h3 className="mt-2 text-3xl font-semibold text-white">{tile.name}</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-white/60"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">
                  Price
                </p>
                <p className="mt-2 text-lg font-semibold text-white">
                  {tile.price ? `$${tile.price}` : "Special tile"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">
                  Rent
                </p>
                <p className="mt-2 text-lg font-semibold text-white">
                  {tile.rent ? `$${tile.rent}` : "Context based"}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4">
              <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">
                Owner
              </p>
              <p className="mt-2 text-base font-medium text-white">
                {owner ? owner.username : "Unowned"}
              </p>
            </div>

            {actionLabel ? (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={onAction}
                  disabled={disabled}
                  className="rounded-2xl bg-[linear-gradient(135deg,#34d399,#14b8a6)] px-4 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-slate-950 disabled:opacity-40"
                >
                  {actionLabel}
                </button>
                <button
                  type="button"
                  onClick={onSecondaryAction || onClose}
                  className="rounded-2xl border border-white/10 bg-white/6 px-4 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-white"
                >
                  {secondaryLabel || "Close"}
                </button>
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export default PropertyPopup;
