"use client";

import React from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  PackageSearch,
  FileSpreadsheet,
  MessageCircle,
  ReceiptText,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/store";

export type ModuleKey =
  | "dashboard"
  | "pos"
  | "inventory"
  | "importer"
  | "whatsapp"
  | "gst";

const items: { key: ModuleKey; label: string; hint: string; icon: React.ElementType }[] = [
  { key: "dashboard", label: "Executive KPI Dashboard", hint: "1", icon: LayoutDashboard },
  { key: "pos", label: "Peak-Hour Fast POS (Billing)", hint: "2", icon: ShoppingCart },
  { key: "inventory", label: "FEFO Inventory & Expiry Control", hint: "3", icon: PackageSearch },
  { key: "importer", label: "1-Click Invoice Importer (CSV/PDF)", hint: "4", icon: FileSpreadsheet },
  { key: "whatsapp", label: "WhatsApp Refills & Home Delivery", hint: "5", icon: MessageCircle },
  { key: "gst", label: "GST Reports & Udhaar Ledger", hint: "6", icon: ReceiptText },
];

export default function Sidebar({
  active,
  onChange,
  collapsed,
  onToggle,
}: {
  active: ModuleKey;
  onChange: (k: ModuleKey) => void;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const { resetDemoData } = useApp();

  return (
    <aside
      className={cn(
        "h-screen sticky top-0 border-r border-slate-200 bg-white flex flex-col",
        collapsed ? "w-[72px]" : "w-[280px]"
      )}
    >
      <div className="h-14 px-3 border-b border-slate-200 flex items-center justify-between">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-emerald-600 text-white grid place-items-center text-sm font-semibold">M</div>
            <div className="leading-tight">
              <div className="text-sm font-semibold text-slate-900">MedFlow</div>
              <div className="text-[11px] text-slate-500">POS + Pharmacy ERP</div>
            </div>
          </div>
        )}
        <button
          onClick={onToggle}
          className="p-2 rounded-md hover:bg-slate-100 text-slate-600"
          aria-label="Toggle sidebar"
        >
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
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-white border-transparent hover:bg-slate-50 text-slate-700"
              )}
              title={collapsed ? it.label : undefined}
            >
              <Icon className={cn("h-4 w-4", isActive ? "text-emerald-700" : "text-slate-500")} />
              {!collapsed && (
                <>
                  <span className="text-sm flex-1">{it.label}</span>
                  <kbd className="text-[10px] px-1.5 py-0.5 rounded border border-slate-200 bg-white text-slate-500 tabular-nums">
                    {it.hint}
                  </kbd>
                </>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200">
        {!collapsed && (
          <button
            onClick={resetDemoData}
            className="w-full text-left text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2 hover:bg-rose-100"
          >
            Reset Demo Data
          </button>
        )}
        {collapsed && (
          <button
            onClick={resetDemoData}
            className="w-full grid place-items-center text-rose-700 bg-rose-50 border border-rose-200 rounded-md py-2 hover:bg-rose-100"
            title="Reset Demo Data"
          >
            ⟲
          </button>
        )}
      </div>
    </aside>
  );
}
