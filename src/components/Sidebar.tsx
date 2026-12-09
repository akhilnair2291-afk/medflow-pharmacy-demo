"use client";

import React, { useState } from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  PackageSearch,
  FileSpreadsheet,
  MessageCircle,
  ReceiptText,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/store";
import LiquidButton from "@/components/ui/LiquidButton";

export type ModuleKey = "dashboard" | "pos" | "inventory" | "importer" | "whatsapp" | "gst";

const items: { key: ModuleKey; label: string; hint: string; icon: React.ElementType }[] = [
  { key: "dashboard", label: "Executive KPI Dashboard", hint: "1", icon: LayoutDashboard },
  { key: "pos", label: "Peak-Hour Fast POS (Billing)", hint: "2", icon: ShoppingCart },
  { key: "inventory", label: "FEFO Inventory & Expiry Control", hint: "3", icon: PackageSearch },
  { key: "importer", label: "1-Click Invoice Importer (CSV/PDF)", hint: "4", icon: FileSpreadsheet },
  { key: "whatsapp", label: "WhatsApp Refills & Home Delivery", hint: "5", icon: MessageCircle },
  { key: "gst", label: "GST Reports & Credit Ledger", hint: "6", icon: ReceiptText },
];

export default function Sidebar({
  active,
  onChange,
  collapsed,
  onToggle,
  mobileCartCount = 0,
}: {
  active: ModuleKey;
  onChange: (k: ModuleKey) => void;
  collapsed: boolean;
  onToggle: () => void;
  mobileCartCount?: number;
}) {
  const { resetDemoData } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);

  const bottomItems: { key: ModuleKey | "more"; label: string; icon: React.ElementType }[] = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "pos", label: "Fast POS", icon: ShoppingCart },
    { key: "inventory", label: "Inventory", icon: PackageSearch },
    { key: "more", label: "More", icon: Menu },
  ];

  return (
    <>
      <aside
        className={cn(
          "hidden md:flex h-screen sticky top-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 backdrop-blur-md flex-col",
          collapsed ? "w-[72px]" : "w-[280px]"
        )}
      >
        <div className="h-14 px-3 border-b border-[var(--border-hairline)] flex items-center justify-between">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-md bg-emerald-600 text-white grid place-items-center text-sm font-semibold">M</div>
              <div className="leading-tight">
                <div className="text-sm font-semibold text-[var(--text-primary)]">MedFlow</div>
                <div className="text-[11px] text-[var(--text-secondary)]">POS + Pharmacy ERP</div>
              </div>
            </div>
          )}
          <button onClick={onToggle} className="p-2 rounded-md hover:bg-white/10 text-[var(--text-secondary)]" aria-label="Toggle sidebar">
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>
        <nav className="p-2 flex-1 space-y-1">
          {items.map((it) => {
            const Icon = it.icon;
            const isActive = active === it.key;
            return (
              <button
                key={it.key}
                onClick={() => onChange(it.key)}
                className={cn(
                  "w-full flex items-center gap-3 px-2.5 py-2 rounded-md border text-left transition-colors",
                  isActive
                    ? "bg-emerald-500/15 border-emerald-300/40 text-[var(--text-primary)] shadow-[0_0_0_1px_rgba(16,185,129,0.25)]"
                    : "bg-transparent border-transparent hover:bg-white/10 text-[var(--text-secondary)]"
                )}
                title={collapsed ? it.label : undefined}
              >
                <Icon className={cn("h-4 w-4", isActive ? "text-emerald-400" : "text-[var(--text-secondary)]")} />
                {!collapsed && (
                  <>
                    <span className="text-sm flex-1">{it.label}</span>
                    <kbd className="text-[10px] px-1.5 py-0.5 rounded border border-[var(--border-hairline)] bg-white/5 text-[var(--text-secondary)] tabular-nums">
                      {it.hint}
                    </kbd>
                  </>
                )}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-[var(--border-hairline)] space-y-3">
          {!collapsed && (
            <>
              <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-mono">SYS.TELEMETRY</div>
              <div className="text-[11px] text-[var(--text-secondary)] font-mono">Local DB: Indexed • 0.0ms</div>
              <LiquidButton variant="danger" className="w-full justify-start text-xs" onClick={resetDemoData}>
                Reset Demo Data
              </LiquidButton>
            </>
          )}
          {collapsed && (
            <LiquidButton variant="danger" className="w-full px-0" onClick={resetDemoData} title="Reset Demo Data">
              ↺
            </LiquidButton>
          )}
        </div>
      </aside>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4 min-h-[56px]">
          {bottomItems.map((b) => {
            const Icon = b.icon;
            const isActive = b.key !== "more" && active === b.key;
            return (
              <button
                key={b.key}
                onClick={() => {
                  if (b.key === "more") setMoreOpen(true);
                  else onChange(b.key as ModuleKey);
                }}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[10px] min-h-[44px]",
                  isActive ? "text-emerald-600 dark:text-emerald-300" : "text-[var(--text-secondary)]"
                )}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {b.key === "pos" && mobileCartCount > 0 && (
                    <span className="absolute -top-2 -right-2 h-4 min-w-4 px-1 rounded-full bg-emerald-600 text-white text-[9px] grid place-items-center">
                      {mobileCartCount}
                    </span>
                  )}
                </span>
                {b.label}
              </button>
            );
          })}
        </div>
      </nav>

      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-[60]">
          <button className="absolute inset-0 bg-black/40" onClick={() => setMoreOpen(false)} aria-label="Close menu" />
          <div className="absolute bottom-0 inset-x-0 rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] backdrop-blur-xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-semibold text-[var(--text-primary)]">More modules</div>
              <button onClick={() => setMoreOpen(false)} className="p-2 rounded-md hover:bg-white/10"><X className="h-4 w-4 text-[var(--text-secondary)]" /></button>
            </div>
            <div className="space-y-2">
              {items.filter((i) => !["dashboard", "pos", "inventory"].includes(i.key)).map((it) => {
                const Icon = it.icon;
                return (
                  <button
                    key={it.key}
                    onClick={() => { onChange(it.key); setMoreOpen(false); }}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-lg border border-[var(--border-hairline)] text-left hover:bg-white/10 min-h-[44px]"
                  >
                    <Icon className="h-4 w-4 text-[var(--text-secondary)]" />
                    <span className="text-sm text-[var(--text-primary)]">{it.label}</span>
                  </button>
                );
              })}
              <LiquidButton variant="danger" className="w-full mt-2" onClick={() => { resetDemoData(); setMoreOpen(false); }}>Reset Demo Data</LiquidButton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
