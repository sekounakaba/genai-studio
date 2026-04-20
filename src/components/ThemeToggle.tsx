"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Moon, Sun, Monitor } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ─── Theme Toggle Component ─────────────────────────────────────────────
// Dark/light/system mode toggle with smooth transitions.
// Syncs with next-themes and persists user preference.
// © 2024 Sekouna KABA - DataSphere Innovation

export default function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="h-9 w-9 rounded-lg bg-muted animate-pulse" />
    );
  }

  const cycleTheme = () => {
    const current = theme || resolvedTheme || "system";
    if (current === "light") {
      setTheme("dark");
    } else if (current === "dark") {
      setTheme("system");
    } else {
      setTheme("light");
    }
  };

  const currentTheme = theme || resolvedTheme || "system";

  return (
    <button
      onClick={cycleTheme}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background hover:bg-accent transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500/50"
      title={`Theme: ${currentTheme === "system" ? "Automatique" : currentTheme === "light" ? "Clair" : "Sombre"}`}
    >
      <AnimatePresence mode="wait">
        {currentTheme === "light" ? (
          <motion.div
            key="light"
            initial={{ rotate: -90, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            exit={{ rotate: 90, scale: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Sun className="h-4 w-4 text-yellow-500" />
          </motion.div>
        ) : currentTheme === "dark" ? (
          <motion.div
            key="dark"
            initial={{ rotate: -90, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            exit={{ rotate: 90, scale: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Moon className="h-4 w-4 text-violet-400" />
          </motion.div>
        ) : (
          <motion.div
            key="system"
            initial={{ rotate: -90, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            exit={{ rotate: 90, scale: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Monitor className="h-4 w-4 text-muted-foreground" />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}
