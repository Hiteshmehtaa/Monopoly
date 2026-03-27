import { motion } from "framer-motion";
import HomePage from "./pages/HomePage";

function App() {
  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <HomePage />
      </motion.div>
    </main>
  );
}

export default App;

