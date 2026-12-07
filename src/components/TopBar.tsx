"use client";

import React, { useState } from "react";
import { ChevronDown, Wifi, WifiOff, Smartphone, GitCompare } from "lucide-react";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function TopBar({
  onOpenCompare,
  onOpenMobile,
}: {
  onOpenCompare: () => void;
  onOpenMobile: () => void;
}) {
  const { storeProfiles, selectedStore, selectedStoreId, setSelectedStoreId, isOnline, setIsOnline, pendingQueue } = useApp();
  const [storeOpen, setStoreOpen] = useState(false);

  return (
    <header className="h-14 border-b border-slate-200 bg-white px-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative">
          <button
            onClick={() => setStoreOpen((v) => !v)}
            className="flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 hover:bg-slate-50 text-left"
          >
            <div className="min-w-0">
              <div className="text-sm font-medium text-slate-900 truncate">{selectedStore.name}</div>
              <div className="text-[11px] text-slate-500">{selectedStore.subtitle}</div>
            </div>
            <ChevronDown className="h-4 w-4 text-slate-500" />
          </button>
          {storeOpen && (
            <div className="absolute z-30 mt-2 w-[340px] rounded-md border border-slate-200 bg-white shadow-lg overflow-hidden">
              {storeProfiles.map((sp) => (
                <button
                  key={sp.id}
                  onClick={() => {
                    setSelectedStoreId(sp.id);
                    setStoreOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 py-2 hover:bg-slate-50",
                    sp.id === selectedStoreId && "bg-emerald-50"
                  )}
                >
                  <div className="text-sm text-slate-900">{sp.name}</div>
                  <div className="text-[11px] text-slate-500">{sp.subtitle}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setIsOnline(!isOnline)}
          className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-md border text-sm",
            isOnline
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-900"
          )}
          title="Toggle offline/online mode"
        >
          {isOnline ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
          <span className="hidden sm:inline">
            {isOnline ? "Online • Synced (0ms lag)" : `Offline Mode • Local Queue Active (${pendingQueue.length} pending bills)`}
          </span>
          <span className="sm:hidden">{isOnline ? "Online" : `Offline (${pendingQueue.length})`}</span>
        </button>

        <button
          onClick={onOpenCompare}
          className="flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 hover:bg-slate-50 text-sm text-slate-700"
        >
          <GitCompare className="h-4 w-4 text-slate-500" />
          <span className="hidden md:inline">Before vs After Legacy ERP</span>
          <span className="md:hidden">Compare</span>
        </button>

        <button
          onClick={onOpenMobile}
          className="flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 hover:bg-slate-50 text-sm text-slate-700"
        >
          <Smartphone className="h-4 w-4 text-slate-500" />
          <span className="hidden md:inline">Owner Mobile View</span>
          <span className="md:hidden">Mobile</span>
        </button>
      </div>
    </header>
  );
}
