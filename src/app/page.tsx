"use client";

import React, { useEffect, useMemo, useState } from "react";
import Sidebar, { ModuleKey } from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import LiquidButton from "@/components/ui/LiquidButton";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Plus,
  Search,
  Send,
  Truck,
  Upload,
  X,
  ArrowUpRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import type { Bill, BillLine, Delivery, InventoryItem, ImportRow } from "@/lib/types";

const fmtINR = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

function daysUntil(dateStr: string) {
  const today = new Date();
  const d = new Date(dateStr + "T00:00:00");
  const diff = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diff;
}

function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-4">
      <div className="w-full max-w-5xl rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-xl backdrop-blur-md">
        <div className="h-12 px-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <div className="text-sm font-semibold text-[var(--text-primary)]">{title}</div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-md">
            <X className="h-4 w-4 text-[var(--text-secondary)]" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

function GlassTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--glass-bg)] backdrop-blur-md px-3 py-2 shadow-lg">
      <div className="text-[11px] text-[var(--text-secondary)]">{label}</div>
      {payload.map((p: any, i: number) => (
        <div key={i} className="text-sm text-[var(--text-primary)] tabular-nums">
          {p.name}: {p.value}
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  const app = useApp();
  const [active, setActive] = useState<ModuleKey>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [showMobile, setShowMobile] = useState(false);
  const [showPalette, setShowPalette] = useState(false);

  const [posQuery, setPosQuery] = useState("");
  const [posCart, setPosCart] = useState<BillLine[]>([]);
  const [paymentMode, setPaymentMode] = useState<"UPI" | "Cash" | "Udhaar">("UPI");
  const [customerName, setCustomerName] = useState("");
  const [showReceipt, setShowReceipt] = useState<Bill | null>(null);
  const [scheduleRefill, setScheduleRefill] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isMetaK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
      if (isMetaK) {
        e.preventDefault();
        setShowPalette(true);
        return;
      }
      if (e.key >= "1" && e.key <= "6") {
        const map: ModuleKey[] = ["dashboard", "pos", "inventory", "importer", "whatsapp", "gst"];
        setActive(map[Number(e.key) - 1]);
      }
      if (e.key === "F2") {
        e.preventDefault();
        setActive("pos");
        setTimeout(() => document.getElementById("pos-search")?.focus(), 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const todayStr = mounted ? new Date().toISOString().slice(0, 10) : "";

  const todayBills = useMemo(() => {
    if (!mounted) return [];
    return app.bills.filter((b) => b.createdAt.slice(0, 10) === todayStr);
  }, [app.bills, mounted, todayStr]);

  const revenueToday = useMemo(() => todayBills.reduce((s, b) => s + b.total, 0), [todayBills]);
  const billsCountToday = mounted
    ? todayBills.length + app.pendingQueue.filter((b) => b.createdAt.slice(0, 10) === todayStr).length
    : 0;

  const criticalExpiries = useMemo(() => {
    if (!mounted) return [];
    return app.inventory
      .map((it) => ({ ...it, d: daysUntil(it.expiry) }))
      .filter((it) => it.d >= 0 && it.d <= 30);
  }, [app.inventory, mounted]);
  const criticalValueAtRisk = useMemo(() => criticalExpiries.reduce((s, it) => s + it.stock * it.mrp, 0), [criticalExpiries]);

  const lowOrOut = useMemo(() => app.inventory.filter((it) => it.stock <= 5), [app.inventory]);
  const saltSubstitutesReady = useMemo(() => {
    const outSalts = new Set(app.inventory.filter((i) => i.stock === 0).map((i) => i.salt));
    return app.inventory.filter((i) => i.stock > 0 && outSalts.has(i.salt)).length;
  }, [app.inventory]);

  const digitalSharePct = 92;
  const refillsDue = app.refills.filter((r) => r.status === "Pending").length;
  const pendingUdhaar = app.udhaar.reduce((s, u) => s + u.amount, 0);
  const activeDeliveries = app.deliveries.filter((d) => d.status !== "Delivered").length;

  const hourlyData = [
    { hour: "8 AM", bills: 8, lag: 0 },
    { hour: "9 AM", bills: 18, lag: 0 },
    { hour: "10 AM", bills: 28, lag: 0 },
    { hour: "11 AM", bills: 35, lag: 0 },
    { hour: "12 PM", bills: 32, lag: 0 },
    { hour: "1 PM", bills: 26, lag: 0 },
    { hour: "4 PM", bills: 20, lag: 0 },
    { hour: "5 PM", bills: 24, lag: 0 },
    { hour: "6 PM", bills: 42, lag: 0 },
    { hour: "7 PM", bills: 46, lag: 0 },
    { hour: "8 PM", bills: 40, lag: 0 },
    { hour: "9 PM", bills: 30, lag: 0 },
  ];

  const salesMix = [
    { name: "Acute/OTC", value: 46, color: "#10b981" },
    { name: "Chronic", value: 38, color: "#22d3ee" },
    { name: "Wellness", value: 16, color: "#f59e0b" },
  ];
  const payMix = [
    { name: "UPI", value: 58, color: "#10b981" },
    { name: "Cash", value: 30, color: "#64748b" },
    { name: "Udhaar", value: 12, color: "#f43f5e" },
  ];

  const posResults = useMemo(() => {
    const q = posQuery.trim().toLowerCase();
    if (!q) return app.inventory.slice(0, 8);
    return app.inventory.filter(
      (it) =>
        it.brand.toLowerCase().includes(q) ||
        it.salt.toLowerCase().includes(q) ||
        (it.barcode ?? "").toLowerCase().includes(q)
    );
  }, [posQuery, app.inventory]);

  const augmentin = app.inventory.find((i) => i.brand === "Augmentin 625 Duo");
  const showSubstituteBanner = posQuery.toLowerCase().includes("augmentin") || posCart.some((l) => l.brand === "Augmentin 625 Duo");
  const substitutes = useMemo(
    () => app.inventory.filter((i) => i.salt.toLowerCase().includes("amoxycillin") && i.stock > 0),
    [app.inventory]
  );

  const addToCart = (item: InventoryItem) => {
    if (item.stock <= 0) return;
    setPosCart((prev) => {
      const existing = prev.find((l) => l.itemId === item.id);
      if (existing) {
        return prev.map((l) => (l.itemId === item.id ? { ...l, qty: l.qty + 1, lineTotal: (l.qty + 1) * l.mrp } : l));
      }
      return [
        ...prev,
        {
          itemId: item.id,
          brand: item.brand,
          salt: item.salt,
          batch: item.batch,
          qty: 1,
          mrp: item.mrp,
          cgstPct: 6,
          sgstPct: 6,
          lineTotal: item.mrp,
        },
      ];
    });
  };

  const cartSubtotal = posCart.reduce((s, l) => s + l.lineTotal, 0);
  const gstTotal = posCart.reduce((s, l) => s + (l.lineTotal * (l.cgstPct + l.sgstPct)) / 100, 0);
  const cartTotal = cartSubtotal + gstTotal;

  const completeBill = () => {
    if (posCart.length === 0) return;
    const bill: Bill = {
      id: `BILL-${Date.now()}`,
      createdAt: new Date().toISOString(),
      lines: posCart,
      subtotal: cartSubtotal,
      gstTotal,
      total: cartTotal,
      paymentMode,
      customerName: customerName.trim() || undefined,
    };
    app.addBill(bill);
    setShowReceipt(bill);
    setPosCart([]);
    setCustomerName("");
  };

  const [invFilter, setInvFilter] = useState<"all" | "exp30" | "low" | "out">("all");
  const filteredInventory = useMemo(() => {
    if (invFilter === "exp30") return app.inventory.filter((i) => daysUntil(i.expiry) >= 0 && daysUntil(i.expiry) <= 30);
    if (invFilter === "low") return app.inventory.filter((i) => i.stock > 0 && i.stock <= 5);
    if (invFilter === "out") return app.inventory.filter((i) => i.stock === 0);
    return app.inventory;
  }, [app.inventory, invFilter]);

  const loadSampleInvoice = () => {
    const sample: ImportRow[] = [
      { name: "Azithral 500mg", batch: "MV-221", expiry: "2027-03-01", qty: 30, ptr: 95, mrp: 132, marginPct: 28 },
      { name: "Pan 40", batch: "MV-222", expiry: "2026-12-15", qty: 50, ptr: 38, mrp: 52, marginPct: 27 },
      { name: "Cetzine 10mg", batch: "MV-223", expiry: "2026-10-10", qty: 40, ptr: 18, mrp: 25, marginPct: 28 },
    ];
    app.setImportStaging(sample);
  };
  const confirmImport = () => {
    if (app.importStaging.length === 0) return;
    const items: InventoryItem[] = app.importStaging.map((r, idx) => ({
      id: `imp-${Date.now()}-${idx}`,
      brand: r.name,
      salt: "Imported (verify)",
      batch: r.batch,
      rack: "Unassigned",
      expiry: r.expiry,
      stock: r.qty,
      mrp: r.mrp,
      ptr: r.ptr,
      marginPct: r.marginPct,
    }));
    app.addInventoryBatch(items);
    app.setImportStaging([]);
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)]">
      <Sidebar active={active} onChange={setActive} collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <div className="flex-1 min-w-0">
        <TopBar onOpenCompare={() => setShowCompare(true)} onOpenMobile={() => setShowMobile(true)} onOpenPalette={() => setShowPalette(true)} />

        <main className="p-4 md:p-6 space-y-4">
          {active === "dashboard" && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-mono">SYS.MODULE // 01</div>
                  <h1 className="text-lg font-semibold text-[var(--text-primary)]">Executive KPI Dashboard</h1>
                  <p className="text-sm text-[var(--text-secondary)]">Real-time pharmacy operations snapshot (local-first demo).</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-3">
                {[
                  { title: "Today's Revenue", value: mounted ? fmtINR(revenueToday) : "₹48,920", note: "+14.2% vs yesterday", tone: "emerald" },
                  { title: "Bills Processed Today", value: mounted ? String(billsCountToday) : "142", note: "Avg checkout: 22 sec • Peak: 6–9 PM", tone: "slate" },
                  { title: "Critical Expiries (< 30d)", value: mounted ? `${criticalExpiries.length} Batches` : "4 Batches", note: mounted ? `${fmtINR(criticalValueAtRisk)} at risk` : "₹6,450 at risk", tone: "rose", onClick: () => setActive("inventory") },
                  { title: "Stockout & Low Stock", value: mounted ? `${lowOrOut.length} SKUs` : "5 SKUs", note: mounted ? `${saltSubstitutesReady} Salt Substitutes Ready` : "3 Salt Substitutes Ready", tone: "amber" },
                  { title: "WhatsApp Digital Share", value: `${digitalSharePct}%`, note: `${refillsDue} Chronic Refills Due`, tone: "emerald" },
                  { title: "Pending Udhaar & Deliveries", value: fmtINR(pendingUdhaar), note: `${activeDeliveries} Active Home Deliveries`, tone: "slate" },
                ].map((k) => (
                  <button
                    key={k.title}
                    onClick={k.onClick}
                    className={cn(
                      "text-left rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 hover:shadow-lg transition-all",
                      "backdrop-blur-sm"
                    )}
                  >
                    <div className="text-[11px] text-[var(--text-secondary)]">{k.title}</div>
                    <div className="mt-1 text-xl font-semibold text-[var(--text-primary)] tabular-nums">{k.value}</div>
                    <div className={cn("mt-1 text-[11px]", k.tone === "emerald" && "text-emerald-600 dark:text-emerald-300", k.tone === "rose" && "text-rose-600 dark:text-rose-300", k.tone === "amber" && "text-amber-600 dark:text-amber-300", k.tone === "slate" && "text-[var(--text-secondary)]")}>{k.note}</div>
                  </button>
                ))}
              </div>

              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">Hourly Peak-Rush Throughput & Latency</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Emerald bars + dashed cyan 0ms latency line.</div>
                  </div>
                  <div className="text-[11px] px-2 py-1 rounded-full border border-emerald-300/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">0ms lag</div>
                </div>
                <div className="h-64 mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={hourlyData}>
                      <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
                      <YAxis tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
                      <Tooltip content={<GlassTooltip />} />
                      <Bar dataKey="bills" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
                      <Line type="monotone" dataKey="lag" stroke="#22d3ee" strokeDasharray="6 4" strokeWidth={2} dot={false} />
                      <defs>
                        <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0.35} />
                        </linearGradient>
                      </defs>
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <div className="text-sm font-semibold text-[var(--text-primary)] mb-3">Needs Attention Now</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button onClick={() => setActive("inventory")} className="text-left rounded-md border border-rose-300/30 bg-rose-500/10 p-3 hover:bg-rose-500/20 transition-colors group">
                    <div className="flex items-center justify-between text-rose-700 dark:text-rose-300 text-sm font-medium">
                      <span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> Return expiring batches</span>
                      <ArrowUpRight className="h-4 w-4 opacity-70 group-hover:opacity-100" />
                    </div>
                    <div className="text-[11px] text-rose-700/80 dark:text-rose-300/80 mt-1">Prevent losses on near-expiry inventory.</div>
                  </button>
                  <button onClick={() => setActive("whatsapp")} className="text-left rounded-md border border-emerald-300/30 bg-emerald-500/10 p-3 hover:bg-emerald-500/20 transition-colors group">
                    <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-300 text-sm font-medium">
                      <span className="flex items-center gap-2"><Send className="h-4 w-4" /> Send refill reminders</span>
                      <ArrowUpRight className="h-4 w-4 opacity-70 group-hover:opacity-100" />
                    </div>
                    <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 mt-1">Recover chronic revenue in 1 click.</div>
                  </button>
                  <button onClick={() => setActive("importer")} className="text-left rounded-md border border-[var(--border-hairline)] bg-white/5 p-3 hover:bg-white/10 transition-colors group">
                    <div className="flex items-center justify-between text-[var(--text-primary)] text-sm font-medium">
                      <span className="flex items-center gap-2"><Upload className="h-4 w-4" /> Import distributor CSV</span>
                      <ArrowUpRight className="h-4 w-4 opacity-70 group-hover:opacity-100" />
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-1">Stage and add stock with margin checks.</div>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* POS */}
          {active === "pos" && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <div className="xl:col-span-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-mono">SYS.MODULE // 02</div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">Peak-Hour Fast Billing (POS)</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Press F2 anytime to focus search.</div>
                  </div>
                </div>

                <div className="mt-3 relative">
                  <Search className="h-4 w-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="pos-search"
                    value={posQuery}
                    onChange={(e) => setPosQuery(e.target.value)}
                    placeholder="Search brand, barcode, or salt/composition (e.g., Dolo, Augmentin, Paracetamol)"
                    className="w-full pl-9 pr-3 py-2.5 rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                  />
                </div>

                {showSubstituteBanner && augmentin && augmentin.stock === 0 && (
                  <div className="mt-3 rounded-md border border-emerald-300/40 bg-emerald-500/10 p-3">
                    <div className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Substitute available (same salt: Amoxycillin + Clavulanate 625)</div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-1">Augmentin 625 Duo is out of stock. In-stock alternatives:</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {substitutes.map((s) => (
                        <LiquidButton key={s.id} variant="glass" onClick={() => addToCart(s)} className="px-3 py-1.5 text-sm">
                          <Plus className="h-3.5 w-3.5" /> Add {s.brand}
                        </LiquidButton>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2">
                  {posResults.map((it) => (
                    <button
                      key={it.id}
                      onClick={() => addToCart(it)}
                      disabled={it.stock <= 0}
                      className={cn(
                        "text-left rounded-md border p-3 hover:bg-white/10",
                        it.stock <= 0 ? "border-[var(--border-hairline)] opacity-60" : "border-[var(--border-hairline)] bg-transparent"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium text-[var(--text-primary)]">{it.brand}</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">{it.salt}</div>
                        </div>
                        <div className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">{fmtINR(it.mrp)}</div>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className={cn("px-2 py-0.5 rounded-full border", it.stock <= 0 ? "border-rose-300/40 text-rose-600 dark:text-rose-300" : "border-[var(--border-hairline)] text-[var(--text-secondary)]")}>
                          {it.stock <= 0 ? "Out of stock" : `Stock: ${it.stock}`}
                        </span>
                        <span className="text-[var(--text-secondary)]">FEFO: {it.batch} • Exp {it.expiry}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <div className="text-sm font-semibold text-[var(--text-primary)]">Current Bill</div>
                <div className="mt-3 space-y-2">
                  {posCart.length === 0 && <div className="text-sm text-[var(--text-secondary)]">No items added yet.</div>}
                  {posCart.map((l) => (
                    <div key={l.itemId} className="flex items-center justify-between border border-[var(--border-hairline)] rounded-md px-3 py-2">
                      <div className="min-w-0">
                        <div className="text-sm text-[var(--text-primary)] truncate">{l.brand}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">Batch {l.batch} • Qty {l.qty}</div>
                      </div>
                      <div className="text-sm font-medium text-[var(--text-primary)] tabular-nums">{fmtINR(l.lineTotal)}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t border-[var(--border-hairline)] pt-3 space-y-2 text-sm">
                  <div className="flex justify-between text-[var(--text-secondary)]"><span>Subtotal</span><span className="tabular-nums">{fmtINR(cartSubtotal)}</span></div>
                  <div className="flex justify-between text-[var(--text-secondary)]"><span>GST (CGST+SGST)</span><span className="tabular-nums">{fmtINR(Math.round(gstTotal))}</span></div>
                  <div className="flex justify-between text-[var(--text-primary)] font-semibold"><span>Total</span><span className="tabular-nums">{fmtINR(Math.round(cartTotal))}</span></div>
                </div>

                <div className="mt-4 space-y-2">
                  <label className="text-[11px] text-[var(--text-secondary)]">Customer (optional)</label>
                  <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="Walk-in / Name" />
                  <label className="text-[11px] text-[var(--text-secondary)]">Payment Mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["UPI", "Cash", "Udhaar"] as const).map((m) => (
                      <button key={m} onClick={() => setPaymentMode(m)} className={cn("px-2 py-2 rounded-md border text-sm", paymentMode === m ? "border-emerald-300/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "border-[var(--border-hairline)] text-[var(--text-secondary)]")}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <LiquidButton variant="primary" onClick={completeBill} disabled={posCart.length === 0} className="mt-4 w-full">
                  <CheckCircle2 className="h-4 w-4" /> Complete Bill & Send on WhatsApp
                </LiquidButton>
              </div>
            </div>
          )}

          {/* Inventory */}
          {active === "inventory" && (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-mono">SYS.MODULE // 03</div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">FEFO Inventory & Expiry Control</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {([
                    ["all", "All"],
                    ["exp30", "Expiring < 30d"],
                    ["low", "Low Stock"],
                    ["out", "Out of Stock"],
                  ] as const).map(([k, label]) => (
                    <LiquidButton key={k} variant={invFilter === k ? "primary" : "glass"} onClick={() => setInvFilter(k)} className="px-3 py-1.5 text-sm">
                      {label}
                    </LiquidButton>
                  ))}
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] text-[var(--text-secondary)] border-b border-[var(--border-hairline)]">
                      <th className="py-2 pr-3">Brand</th><th className="py-2 pr-3">Salt</th><th className="py-2 pr-3">Batch</th><th className="py-2 pr-3">Rack</th><th className="py-2 pr-3">Expiry</th><th className="py-2 pr-3">Stock</th><th className="py-2 pr-3">MRP</th><th className="py-2 pr-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInventory.map((it) => {
                      const d = daysUntil(it.expiry);
                      const expBadge = d <= 7 ? "border-rose-300/40 text-rose-600 dark:text-rose-300" : d <= 30 ? "border-amber-300/40 text-amber-600 dark:text-amber-300" : "border-emerald-300/40 text-emerald-600 dark:text-emerald-300";
                      return (
                        <tr key={it.id} className="border-b border-[var(--border-hairline)]">
                          <td className="py-2 pr-3 text-[var(--text-primary)]">{it.brand}</td>
                          <td className="py-2 pr-3 text-[var(--text-secondary)]">{it.salt}</td>
                          <td className="py-2 pr-3 text-[var(--text-secondary)] tabular-nums">{it.batch}</td>
                          <td className="py-2 pr-3 text-[var(--text-secondary)]">{it.rack}</td>
                          <td className="py-2 pr-3"><span className={cn("px-2 py-0.5 rounded-full border text-[11px] tabular-nums", expBadge)}>{d >= 0 ? `${d}d` : "Expired"}</span></td>
                          <td className="py-2 pr-3 tabular-nums text-[var(--text-primary)]">{it.stock}</td>
                          <td className="py-2 pr-3 tabular-nums text-[var(--text-primary)]">{fmtINR(it.mrp)}</td>
                          <td className="py-2 pr-3"><div className="flex gap-2"><LiquidButton variant="glass" className="px-2 py-1 text-[11px]">Distributor Return</LiquidButton><LiquidButton variant="glass" className="px-2 py-1 text-[11px]">Reorder PO</LiquidButton></div></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Importer */}
          {active === "importer" && (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
              <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-mono">SYS.MODULE // 04</div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">1-Click Distributor Invoice Importer</div>
              <div className="text-[11px] text-[var(--text-secondary)] mt-1">Drop files or load a sample invoice, review staging rows, then confirm.</div>
              <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-1 rounded-md border-2 border-dashed border-[var(--border-hairline)] bg-white/5 p-6 text-center">
                  <Upload className="h-6 w-6 text-[var(--text-secondary)] mx-auto" />
                  <div className="mt-2 text-sm text-[var(--text-primary)]">Drag & drop CSV/PDF here</div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-1">Demo uses staging preview.</div>
                  <LiquidButton variant="primary" onClick={loadSampleInvoice} className="mt-4">Load Sample Invoice (Mahaveer #INV-8841)</LiquidButton>
                </div>
                <div className="lg:col-span-2">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium text-[var(--text-primary)]">Staging Review</div>
                    <LiquidButton variant="primary" onClick={confirmImport} disabled={app.importStaging.length === 0}>Confirm & Add All to Live Stock</LiquidButton>
                  </div>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="text-left text-[11px] text-[var(--text-secondary)] border-b border-[var(--border-hairline)]"><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Batch</th><th className="py-2 pr-3">Expiry</th><th className="py-2 pr-3">Qty</th><th className="py-2 pr-3">PTR</th><th className="py-2 pr-3">MRP</th><th className="py-2 pr-3">Margin %</th></tr></thead>
                      <tbody>
                        {app.importStaging.length === 0 && (<tr><td colSpan={7} className="py-3 text-[var(--text-secondary)] text-sm">No staging rows.</td></tr>)}
                        {app.importStaging.map((r, idx) => (
                          <tr key={idx} className="border-b border-[var(--border-hairline)]">
                            <td className="py-2 pr-3 text-[var(--text-primary)]">{r.name}</td><td className="py-2 pr-3 tabular-nums text-[var(--text-secondary)]">{r.batch}</td><td className="py-2 pr-3 tabular-nums text-[var(--text-secondary)]">{r.expiry}</td><td className="py-2 pr-3 tabular-nums text-[var(--text-secondary)]">{r.qty}</td><td className="py-2 pr-3 tabular-nums text-[var(--text-secondary)]">{fmtINR(r.ptr)}</td><td className="py-2 pr-3 tabular-nums text-[var(--text-secondary)]">{fmtINR(r.mrp)}</td><td className="py-2 pr-3 tabular-nums text-[var(--text-secondary)]">{r.marginPct}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* WhatsApp */}
          {active === "whatsapp" && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-mono">SYS.MODULE // 05</div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">Chronic Patient Refill Queue</div>
                <div className="mt-3 space-y-2">
                  {app.refills.map((r) => (
                    <div key={r.id} className="rounded-md border border-[var(--border-hairline)] p-3 flex items-center justify-between gap-3">
                      <div><div className="text-sm font-medium text-[var(--text-primary)]">{r.patientName}</div><div className="text-[11px] text-[var(--text-secondary)]">{r.medicine} • Due in {r.dueInDays} day(s)</div></div>
                      {r.status === "Pending" ? (
                        <LiquidButton variant="primary" onClick={() => app.markRefillSent(r.id)} className="px-3 py-1.5 text-sm"><Send className="h-3.5 w-3.5" /> Send Reminder</LiquidButton>
                      ) : (<span className="px-2 py-1 rounded-full border border-emerald-300/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px]">Sent ✓</span>)}
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <div className="text-sm font-semibold text-[var(--text-primary)]">Delivery Status Board</div>
                <div className="mt-3 space-y-3">
                  {app.deliveries.map((d) => (
                    <div key={d.id} className="rounded-md border border-[var(--border-hairline)] p-3">
                      <div className="flex items-center justify-between"><div><div className="text-sm font-medium text-[var(--text-primary)]">{d.customerName}</div><div className="text-[11px] text-[var(--text-secondary)]">{d.orderId} • {d.address}</div></div><Truck className="h-4 w-4 text-[var(--text-secondary)]" /></div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(["Received", "Packed", "Out for Delivery", "Delivered"] as Delivery["status"][]).map((st) => (
                          <button key={st} onClick={() => app.updateDeliveryStatus(d.id, st)} className={cn("px-2 py-1 rounded-md border text-[11px]", d.status === st ? "border-emerald-300/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "border-[var(--border-hairline)] text-[var(--text-secondary)]")}>{st}</button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* GST */}
          {active === "gst" && (
            <div className="space-y-4">
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-mono">SYS.MODULE // 06</div>
                <div className="flex items-center justify-between">
                  <div><div className="text-sm font-semibold text-[var(--text-primary)]">GST Summary (Monthly)</div><div className="text-[11px] text-[var(--text-secondary)]">Demo summary values.</div></div>
                  <LiquidButton variant="glass"><Download className="h-4 w-4" /> Export GSTR Summary</LiquidButton>
                </div>
                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="rounded-md border border-[var(--border-hairline)] p-3"><div className="text-[11px] text-[var(--text-secondary)]">Output GST</div><div className="text-lg font-semibold text-[var(--text-primary)] tabular-nums">₹18,420</div></div>
                  <div className="rounded-md border border-[var(--border-hairline)] p-3"><div className="text-[11px] text-[var(--text-secondary)]">Input Tax Credit (ITC)</div><div className="text-lg font-semibold text-[var(--text-primary)] tabular-nums">₹11,260</div></div>
                  <div className="rounded-md border border-[var(--border-hairline)] p-3"><div className="text-[11px] text-[var(--text-secondary)]">Net Payable</div><div className="text-lg font-semibold text-[var(--text-primary)] tabular-nums">₹7,160</div></div>
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <div className="text-sm font-semibold text-[var(--text-primary)]">Customer Udhaar Ledger</div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-left text-[11px] text-[var(--text-secondary)] border-b border-[var(--border-hairline)]"><th className="py-2 pr-3">Customer</th><th className="py-2 pr-3">Area</th><th className="py-2 pr-3">Amount</th><th className="py-2 pr-3">Last Txn</th><th className="py-2 pr-3">Action</th></tr></thead>
                    <tbody>
                      {app.udhaar.map((u) => (
                        <tr key={u.id} className="border-b border-[var(--border-hairline)]">
                          <td className="py-2 pr-3 text-[var(--text-primary)]">{u.customerName}</td><td className="py-2 pr-3 text-[var(--text-secondary)]">{u.area}</td><td className="py-2 pr-3 tabular-nums text-[var(--text-primary)]">{fmtINR(u.amount)}</td><td className="py-2 pr-3 tabular-nums text-[var(--text-secondary)]">{u.lastTxn}</td>
                          <td className="py-2 pr-3"><div className="flex gap-2"><LiquidButton variant="glass" className="px-2 py-1 text-[11px]" onClick={() => app.recordUdhaarPayment(u.id, 500)}>Record Payment</LiquidButton><LiquidButton variant="glass" className="px-2 py-1 text-[11px]">Send UPI Link</LiquidButton></div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <Modal open={showCompare} title="Before vs After Legacy ERP" onClose={() => setShowCompare(false)}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-[var(--border-hairline)] p-4"><div className="text-sm font-semibold text-[var(--text-primary)] mb-2">Legacy Pharmacy Software</div><ul className="space-y-2 text-sm text-[var(--text-secondary)] list-disc pl-5"><li>Peak-hour freezes and slow billing.</li><li>Manual CSV entry and missed expiries.</li></ul></div>
          <div className="rounded-lg border border-emerald-300/30 bg-emerald-500/10 p-4"><div className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 mb-2">MedFlow</div><ul className="space-y-2 text-sm text-[var(--text-primary)] list-disc pl-5"><li>Local-first 0ms actions, FEFO alerts, WhatsApp flows.</li></ul></div>
        </div>
      </Modal>

      <Modal open={showMobile} title="Owner Mobile View (Preview)" onClose={() => setShowMobile(false)}>
        <div className="flex justify-center"><div className="w-[360px] rounded-[28px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-xl p-3"><div className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3"><div className="text-xs text-[var(--text-secondary)]">MedFlow Owner</div><div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3"><div className="text-[11px] text-[var(--text-secondary)]">Today Sales</div><div className="text-xl font-semibold text-[var(--text-primary)] tabular-nums">{mounted ? fmtINR(revenueToday) : "₹48,920"}</div></div></div></div></div>
      </Modal>

      <Modal open={showPalette} title="Command Palette (Demo)" onClose={() => setShowPalette(false)}>
        <div className="text-sm text-[var(--text-secondary)]">Press <span className="font-mono text-[var(--text-primary)]">Ctrl/Cmd+K</span> to open this. Use sidebar keys <span className="font-mono text-[var(--text-primary)]">1–6</span> to jump modules.</div>
      </Modal>

      <Modal open={!!showReceipt} title="WhatsApp Digital Receipt Preview" onClose={() => setShowReceipt(null)}>
        {showReceipt && (
          <div className="space-y-4">
            <div className="rounded-md border border-[var(--border-hairline)] p-4">
              <div className="text-sm font-semibold text-[var(--text-primary)]">MedFlow Pharmacy</div>
              <div className="text-[11px] text-[var(--text-secondary)]">{app.selectedStore.name}</div>
              <div className="mt-3 text-xs text-[var(--text-secondary)] space-y-1"><div>Bill ID: <span className="tabular-nums">{showReceipt.id}</span></div><div>Date: <span className="tabular-nums">{new Date(showReceipt.createdAt).toLocaleString()}</span></div><div>Payment: {showReceipt.paymentMode}</div></div>
              <div className="mt-3 border-t border-[var(--border-hairline)] pt-3 space-y-1 text-sm">{showReceipt.lines.map((l) => (<div key={l.itemId} className="flex justify-between"><span className="text-[var(--text-secondary)]">{l.brand} × {l.qty}</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(l.lineTotal)}</span></div>))}</div>
              <div className="mt-3 border-t border-[var(--border-hairline)] pt-3 text-sm space-y-1"><div className="flex justify-between"><span className="text-[var(--text-secondary)]">GST</span><span className="tabular-nums">{fmtINR(Math.round(showReceipt.gstTotal))}</span></div><div className="flex justify-between font-semibold"><span className="text-[var(--text-primary)]">Total</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(Math.round(showReceipt.total))}</span></div></div>
            </div>
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]"><input type="checkbox" checked={scheduleRefill} onChange={(e) => setScheduleRefill(e.target.checked)} />Schedule 30-Day Chronic Refill Reminder</label>
            <div className="flex justify-end gap-2"><LiquidButton variant="glass" onClick={() => setShowReceipt(null)}>Close</LiquidButton><LiquidButton variant="primary" onClick={() => setShowReceipt(null)}>Send via WhatsApp (Demo)</LiquidButton></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
