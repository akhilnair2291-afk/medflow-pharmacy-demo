"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, Wifi, WifiOff, Sun, Moon } from "lucide-react";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import LiquidButton from "@/components/ui/LiquidButton";

export default function TopBar() {
  const { storeProfiles, selectedStore, selectedStoreId, setSelectedStoreId, isOnline, setIsOnline, pendingQueue } = useApp();
  const [storeOpen, setStoreOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = (localStorage.getItem("medflow_theme") as "light" | "dark" | null);
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
    const initial = saved ?? (prefersDark ? "dark" : "light");
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  const toggleTheme = async () => {
    const next = theme === "dark" ? "light" : "dark";
    const apply = () => {
      setTheme(next);
      localStorage.setItem("medflow_theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
    };
    const doc: any = document;
    if (doc.startViewTransition) {
      await doc.startViewTransition(apply).finished;
    } else {
      apply();
    }
  };

  return (
    <header className="relative z-50 h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 backdrop-blur-md px-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative min-w-0">
          <button
            onClick={() => setStoreOpen((v) => !v)}
            className="flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--glass-bg)] hover:bg-white/60 dark:hover:bg-white/10 text-left min-w-0"
          >
            <div className="min-w-0">
              <div className="text-sm font-medium text-[var(--text-primary)] truncate max-w-[155px] sm:max-w-none">{selectedStore.name}</div>
              <div className="text-[11px] text-[var(--text-secondary)] truncate max-w-[155px] sm:max-w-none">{selectedStore.subtitle}</div>
            </div>
            <ChevronDown className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
          </button>
          {storeOpen && (
            <div className="absolute z-[100] mt-2 w-[min(340px,calc(100vw-2rem))] max-h-[70vh] overflow-y-auto rounded-md border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl">
              {storeProfiles.map((sp) => (
                <button
                  key={sp.id}
                  onClick={() => {
                    setSelectedStoreId(sp.id);
                    setStoreOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 py-2 hover:bg-white/60 dark:hover:bg-white/10",
                    sp.id === selectedStoreId && "bg-blue-500/10"
                  )}
                >
                  <div className="text-sm text-[var(--text-primary)]">{sp.name}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{sp.subtitle}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <LiquidButton
          variant="status"
          onClick={() => setIsOnline(!isOnline)}
          className={cn("px-2 sm:px-3", !isOnline && "border-amber-300/60 bg-amber-500/15 text-amber-900 dark:text-amber-200")}
          title="Toggle offline/online mode"
        >
          {isOnline ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
          <span className="hidden sm:inline">
            {isOnline ? "Online • Synced (0ms lag)" : `Offline Mode • Local Queue Active (${pendingQueue.length} pending bills)`}
          </span>
          <span className="sm:hidden text-[11px] whitespace-nowrap">{isOnline ? "Synced • 0ms" : `Offline (${pendingQueue.length})`}</span>
        </LiquidButton>

        {mounted && (
          <LiquidButton variant="glass" onClick={toggleTheme} aria-label="Toggle theme" className="min-w-[40px] min-h-[40px] px-2">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </LiquidButton>
        )}
      </div>
    </header>
  );
}
