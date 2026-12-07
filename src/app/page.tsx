"use client";

import React, { useEffect, useMemo, useState } from "react";
import Sidebar, { ModuleKey } from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Download,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Truck,
  Upload,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Line,
  LineChart,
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
    <div className="fixed inset-0 z-50 bg-black/30 grid place-items-center p-4">
      <div className="w-full max-w-5xl rounded-lg bg-white border border-slate-200 shadow-xl">
        <div className="h-12 px-4 border-b border-slate-200 flex items-center justify-between">
          <div className="text-sm font-semibold text-slate-900">{title}</div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-md">
            <X className="h-4 w-4 text-slate-600" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const app = useApp();
  const [active, setActive] = useState<ModuleKey>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [showMobile, setShowMobile] = useState(false);

  // POS state
  const [posQuery, setPosQuery] = useState("");
  const [posCart, setPosCart] = useState<BillLine[]>([]);
  const [paymentMode, setPaymentMode] = useState<"UPI" | "Cash" | "Udhaar">("UPI");
  const [customerName, setCustomerName] = useState("");
  const [showReceipt, setShowReceipt] = useState<Bill | null>(null);
  const [scheduleRefill, setScheduleRefill] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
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
    // quick proxy: count in-stock items that share salts with some out-of-stock items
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
    { name: "Chronic", value: 38, color: "#0ea5e9" },
    { name: "Wellness", value: 16, color: "#f59e0b" },
  ];
  const payMix = [
    { name: "UPI", value: 58, color: "#10b981" },
    { name: "Cash", value: 30, color: "#64748b" },
    { name: "Udhaar", value: 12, color: "#f43f5e" },
  ];

  // POS search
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

  // Inventory filters
  const [invFilter, setInvFilter] = useState<"all" | "exp30" | "low" | "out">("all");
  const filteredInventory = useMemo(() => {
    if (invFilter === "exp30") return app.inventory.filter((i) => daysUntil(i.expiry) >= 0 && daysUntil(i.expiry) <= 30);
    if (invFilter === "low") return app.inventory.filter((i) => i.stock > 0 && i.stock <= 5);
    if (invFilter === "out") return app.inventory.filter((i) => i.stock === 0);
    return app.inventory;
  }, [app.inventory, invFilter]);

  // Importer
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
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar active={active} onChange={setActive} collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />

      <div className="flex-1 min-w-0">
        <TopBar onOpenCompare={() => setShowCompare(true)} onOpenMobile={() => setShowMobile(true)} />

        <main className="p-4 md:p-6 space-y-4">
          {/* Dashboard */}
          {active === "dashboard" && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h1 className="text-lg font-semibold text-slate-900">Executive KPI Dashboard</h1>
                  <p className="text-sm text-slate-500">Real-time pharmacy operations snapshot (local-first demo).</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-3">
                {[
                  { title: "Today's Revenue", value: fmtINR(revenueToday), note: "+14.2% vs yesterday", tone: "emerald" },
                  { title: "Bills Processed Today", value: String(billsCountToday), note: "Avg checkout: 22 sec • Peak: 6–9 PM", tone: "slate" },
                  { title: "Critical Expiries (< 30d)", value: `${criticalExpiries.length} Batches`, note: `${fmtINR(criticalValueAtRisk)} at risk`, tone: "rose", onClick: () => setActive("inventory") },
                  { title: "Stockout & Low Stock", value: `${lowOrOut.length} SKUs`, note: `${saltSubstitutesReady} Salt Substitutes Ready`, tone: "amber" },
                  { title: "WhatsApp Digital Share", value: `${digitalSharePct}%`, note: `${refillsDue} Chronic Refills Due`, tone: "emerald" },
                  { title: "Pending Udhaar & Deliveries", value: fmtINR(pendingUdhaar), note: `${activeDeliveries} Active Home Deliveries`, tone: "slate" },
                ].map((k) => (
                  <button
                    key={k.title}
                    onClick={k.onClick}
                    className={cn(
                      "text-left rounded-lg border bg-white p-3 hover:shadow-sm transition-shadow",
                      "border-slate-200"
                    )}
                  >
                    <div className="text-[11px] text-slate-500">{k.title}</div>
                    <div className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">{k.value}</div>
                    <div className={cn(
                      "mt-1 text-[11px]",
                      k.tone === "emerald" && "text-emerald-700",
                      k.tone === "rose" && "text-rose-700",
                      k.tone === "amber" && "text-amber-700",
                      k.tone === "slate" && "text-slate-500"
                    )}>
                      {k.note}
                    </div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                <div className="xl:col-span-2 rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Hourly Peak-Rush Throughput & Latency</div>
                      <div className="text-[11px] text-slate-500">Flat 0ms local-first response line during rush windows.</div>
                    </div>
                    <div className="text-[11px] px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
                      0ms lag
                    </div>
                  </div>
                  <div className="h-64 mt-3">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={hourlyData}>
                        <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="bills" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                        <Line type="monotone" dataKey="lag" stroke="#10b981" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Sales Mix</div>
                    <div className="h-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={salesMix} dataKey="value" nameKey="name" innerRadius={45} outerRadius={65}>
                            {salesMix.map((e, i) => <Cell key={i} fill={e.color} />)}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-1 text-xs text-slate-600">
                      {salesMix.map((s) => (
                        <div key={s.name} className="flex items-center justify-between">
                          <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}</span>
                          <span className="tabular-nums">{s.value}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-200">
                    <div className="text-sm font-semibold text-slate-900">Payment Breakdown</div>
                    <div className="space-y-1 text-xs text-slate-600 mt-2">
                      {payMix.map((s) => (
                        <div key={s.name} className="flex items-center justify-between">
                          <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}</span>
                          <span className="tabular-nums">{s.value}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-sm font-semibold text-slate-900 mb-3">Needs Attention Now</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button onClick={() => setActive("inventory")} className="text-left rounded-md border border-rose-200 bg-rose-50 p-3 hover:bg-rose-100">
                    <div className="flex items-center gap-2 text-rose-800 text-sm font-medium"><AlertTriangle className="h-4 w-4" /> Return {criticalExpiries.length} Expiring Batches</div>
                    <div className="text-[11px] text-rose-700 mt-1">Prevent losses on near-expiry inventory.</div>
                  </button>
                  <button onClick={() => setActive("whatsapp")} className="text-left rounded-md border border-emerald-200 bg-emerald-50 p-3 hover:bg-emerald-100">
                    <div className="flex items-center gap-2 text-emerald-800 text-sm font-medium"><Send className="h-4 w-4" /> Send {refillsDue} WhatsApp Refill Reminders</div>
                    <div className="text-[11px] text-emerald-700 mt-1">Recover chronic revenue in 1 click.</div>
                  </button>
                  <button onClick={() => setActive("importer")} className="text-left rounded-md border border-slate-200 bg-slate-50 p-3 hover:bg-slate-100">
                    <div className="flex items-center gap-2 text-slate-800 text-sm font-medium"><Upload className="h-4 w-4" /> Import Pending Distributor CSV</div>
                    <div className="text-[11px] text-slate-600 mt-1">Stage and add stock with margin checks.</div>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* POS */}
          {active === "pos" && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <div className="xl:col-span-2 rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Peak-Hour Fast Billing (POS)</div>
                    <div className="text-[11px] text-slate-500">Press F2 anytime to focus search.</div>
                  </div>
                </div>

                <div className="mt-3 relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="pos-search"
                    value={posQuery}
                    onChange={(e) => setPosQuery(e.target.value)}
                    placeholder="Search brand, barcode, or salt/composition (e.g., Dolo, Augmentin, Paracetamol)"
                    className="w-full pl-9 pr-3 py-2.5 rounded-md border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>

                {showSubstituteBanner && augmentin && augmentin.stock === 0 && (
                  <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 p-3">
                    <div className="text-sm font-medium text-emerald-900">Substitute available (same salt: Amoxycillin + Clavulanate 625)</div>
                    <div className="text-[11px] text-emerald-800 mt-1">Augmentin 625 Duo is out of stock. In-stock alternatives:</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {substitutes.map((s) => (
                        <button key={s.id} onClick={() => addToCart(s)} className="px-3 py-1.5 rounded-md border border-emerald-300 bg-white text-sm text-emerald-900 hover:bg-emerald-100 flex items-center gap-1">
                          <Plus className="h-3.5 w-3.5" /> Add {s.brand}
                        </button>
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
                        "text-left rounded-md border p-3 hover:bg-slate-50",
                        it.stock <= 0 ? "border-slate-200 bg-slate-100 opacity-70" : "border-slate-200 bg-white"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium text-slate-900">{it.brand}</div>
                          <div className="text-[11px] text-slate-500">{it.salt}</div>
                        </div>
                        <div className="text-sm font-semibold text-slate-900 tabular-nums">{fmtINR(it.mrp)}</div>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className={cn("px-2 py-0.5 rounded-full border", it.stock <= 0 ? "border-rose-200 bg-rose-50 text-rose-700" : "border-slate-200 bg-slate-50 text-slate-600")}>
                          {it.stock <= 0 ? "Out of stock" : `Stock: ${it.stock}`}
                        </span>
                        <span className="text-slate-500">FEFO: Batch {it.batch} • Exp {it.expiry}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-sm font-semibold text-slate-900">Current Bill</div>
                <div className="mt-3 space-y-2">
                  {posCart.length === 0 && <div className="text-sm text-slate-500">No items added yet.</div>}
                  {posCart.map((l) => (
                    <div key={l.itemId} className="flex items-center justify-between border border-slate-200 rounded-md px-3 py-2">
                      <div className="min-w-0">
                        <div className="text-sm text-slate-900 truncate">{l.brand}</div>
                        <div className="text-[11px] text-slate-500">Batch {l.batch} • Qty {l.qty}</div>
                      </div>
                      <div className="text-sm font-medium text-slate-900 tabular-nums">{fmtINR(l.lineTotal)}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t border-slate-200 pt-3 space-y-2 text-sm">
                  <div className="flex justify-between text-slate-600"><span>Subtotal</span><span className="tabular-nums">{fmtINR(cartSubtotal)}</span></div>
                  <div className="flex justify-between text-slate-600"><span>GST (CGST+SGST)</span><span className="tabular-nums">{fmtINR(Math.round(gstTotal))}</span></div>
                  <div className="flex justify-between text-slate-900 font-semibold"><span>Total</span><span className="tabular-nums">{fmtINR(Math.round(cartTotal))}</span></div>
                </div>

                <div className="mt-4 space-y-2">
                  <label className="text-[11px] text-slate-500">Customer (optional)</label>
                  <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-200" placeholder="Walk-in / Name" />
                  <label className="text-[11px] text-slate-500">Payment Mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["UPI", "Cash", "Udhaar"] as const).map((m) => (
                      <button key={m} onClick={() => setPaymentMode(m)} className={cn("px-2 py-2 rounded-md border text-sm", paymentMode === m ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-700")}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={completeBill}
                  disabled={posCart.length === 0}
                  className="mt-4 w-full px-4 py-2.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="h-4 w-4" /> Complete Bill & Send on WhatsApp
                </button>
              </div>
            </div>
          )}

          {/* Inventory */}
          {active === "inventory" && (
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-slate-900">FEFO Inventory & Expiry Control</div>
                  <div className="text-[11px] text-slate-500">Filter, monitor expiries, and take action quickly.</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {([
                    ["all", "All"],
                    ["exp30", "Expiring < 30d"],
                    ["low", "Low Stock"],
                    ["out", "Out of Stock"],
                  ] as const).map(([k, label]) => (
                    <button key={k} onClick={() => setInvFilter(k)} className={cn("px-3 py-1.5 rounded-md border text-sm", invFilter === k ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-700")}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] text-slate-500 border-b border-slate-200">
                      <th className="py-2 pr-3">Brand</th>
                      <th className="py-2 pr-3">Salt</th>
                      <th className="py-2 pr-3">Batch</th>
                      <th className="py-2 pr-3">Rack</th>
                      <th className="py-2 pr-3">Expiry</th>
                      <th className="py-2 pr-3">Stock</th>
                      <th className="py-2 pr-3">MRP</th>
                      <th className="py-2 pr-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInventory.map((it) => {
                      const d = daysUntil(it.expiry);
                      const expBadge = d <= 7 ? "bg-rose-50 text-rose-700 border-rose-200" : d <= 30 ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-emerald-50 text-emerald-800 border-emerald-200";
                      return (
                        <tr key={it.id} className="border-b border-slate-100">
                          <td className="py-2 pr-3 text-slate-900">{it.brand}</td>
                          <td className="py-2 pr-3 text-slate-600">{it.salt}</td>
                          <td className="py-2 pr-3 text-slate-600 tabular-nums">{it.batch}</td>
                          <td className="py-2 pr-3 text-slate-600">{it.rack}</td>
                          <td className="py-2 pr-3">
                            <span className={cn("px-2 py-0.5 rounded-full border text-[11px] tabular-nums", expBadge)}>{d >= 0 ? `${d}d` : "Expired"}</span>
                          </td>
                          <td className="py-2 pr-3 tabular-nums text-slate-900">{it.stock}</td>
                          <td className="py-2 pr-3 tabular-nums text-slate-900">{fmtINR(it.mrp)}</td>
                          <td className="py-2 pr-3">
                            <div className="flex gap-2">
                              <button className="px-2 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-[11px]">Distributor Return</button>
                              <button className="px-2 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-[11px]">Reorder PO</button>
                            </div>
                          </td>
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
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="text-sm font-semibold text-slate-900">1-Click Distributor Invoice Importer (CSV / PDF)</div>
              <div className="text-[11px] text-slate-500 mt-1">Drop files or load a sample invoice, review staging rows, then confirm.</div>

              <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-1 rounded-md border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <Upload className="h-6 w-6 text-slate-500 mx-auto" />
                  <div className="mt-2 text-sm text-slate-700">Drag & drop CSV/PDF here</div>
                  <div className="text-[11px] text-slate-500 mt-1">Demo uses staging preview (no real parsing).</div>
                  <button onClick={loadSampleInvoice} className="mt-4 px-3 py-2 rounded-md bg-emerald-600 text-white text-sm hover:bg-emerald-700">
                    Load Sample Distributor Invoice (Mahaveer Pharma #INV-8841)
                  </button>
                </div>

                <div className="lg:col-span-2">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium text-slate-900">Staging Review</div>
                    <button
                      onClick={confirmImport}
                      disabled={app.importStaging.length === 0}
                      className="px-3 py-2 rounded-md border border-emerald-300 bg-emerald-50 text-emerald-900 text-sm hover:bg-emerald-100 disabled:opacity-50"
                    >
                      Confirm & Add All to Live Stock
                    </button>
                  </div>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-[11px] text-slate-500 border-b border-slate-200">
                          <th className="py-2 pr-3">Name</th>
                          <th className="py-2 pr-3">Batch</th>
                          <th className="py-2 pr-3">Expiry</th>
                          <th className="py-2 pr-3">Qty</th>
                          <th className="py-2 pr-3">PTR</th>
                          <th className="py-2 pr-3">MRP</th>
                          <th className="py-2 pr-3">Margin %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {app.importStaging.length === 0 && (
                          <tr><td colSpan={7} className="py-3 text-slate-500 text-sm">No staging rows. Load sample invoice to begin.</td></tr>
                        )}
                        {app.importStaging.map((r, idx) => (
                          <tr key={idx} className="border-b border-slate-100">
                            <td className="py-2 pr-3 text-slate-900">{r.name}</td>
                            <td className="py-2 pr-3 tabular-nums">{r.batch}</td>
                            <td className="py-2 pr-3 tabular-nums">{r.expiry}</td>
                            <td className="py-2 pr-3 tabular-nums">{r.qty}</td>
                            <td className="py-2 pr-3 tabular-nums">{fmtINR(r.ptr)}</td>
                            <td className="py-2 pr-3 tabular-nums">{fmtINR(r.mrp)}</td>
                            <td className="py-2 pr-3 tabular-nums">{r.marginPct}%</td>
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
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-sm font-semibold text-slate-900">Chronic Patient Refill Queue</div>
                <div className="mt-3 space-y-2">
                  {app.refills.map((r) => (
                    <div key={r.id} className="rounded-md border border-slate-200 p-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-slate-900">{r.patientName}</div>
                        <div className="text-[11px] text-slate-500">{r.medicine} • Due in {r.dueInDays} day(s)</div>
                      </div>
                      {r.status === "Pending" ? (
                        <button onClick={() => app.markRefillSent(r.id)} className="px-3 py-1.5 rounded-md bg-emerald-600 text-white text-sm hover:bg-emerald-700 flex items-center gap-1">
                          <Send className="h-3.5 w-3.5" /> Send WhatsApp Reminder
                        </button>
                      ) : (
                        <span className="px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px]">Sent ✓</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-sm font-semibold text-slate-900">Delivery Status Board</div>
                <div className="mt-3 space-y-3">
                  {app.deliveries.map((d) => (
                    <div key={d.id} className="rounded-md border border-slate-200 p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium text-slate-900">{d.customerName}</div>
                          <div className="text-[11px] text-slate-500">{d.orderId} • {d.address}</div>
                        </div>
                        <Truck className="h-4 w-4 text-slate-500" />
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(["Received", "Packed", "Out for Delivery", "Delivered"] as Delivery["status"][]).map((st) => (
                          <button
                            key={st}
                            onClick={() => app.updateDeliveryStatus(d.id, st)}
                            className={cn("px-2 py-1 rounded-md border text-[11px]", d.status === st ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-600")}
                          >
                            {st}
                          </button>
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
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">GST Summary (Monthly)</div>
                    <div className="text-[11px] text-slate-500">Demo summary values for quick review.</div>
                  </div>
                  <button className="px-3 py-2 rounded-md border border-slate-200 hover:bg-slate-50 text-sm flex items-center gap-2">
                    <Download className="h-4 w-4 text-slate-500" /> Export GSTR Summary
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="rounded-md border border-slate-200 p-3"><div className="text-[11px] text-slate-500">Output GST</div><div className="text-lg font-semibold text-slate-900 tabular-nums">₹18,420</div></div>
                  <div className="rounded-md border border-slate-200 p-3"><div className="text-[11px] text-slate-500">Input Tax Credit (ITC)</div><div className="text-lg font-semibold text-slate-900 tabular-nums">₹11,260</div></div>
                  <div className="rounded-md border border-slate-200 p-3"><div className="text-[11px] text-slate-500">Net Payable</div><div className="text-lg font-semibold text-slate-900 tabular-nums">₹7,160</div></div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-sm font-semibold text-slate-900">Customer Udhaar Ledger</div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[11px] text-slate-500 border-b border-slate-200">
                        <th className="py-2 pr-3">Customer</th>
                        <th className="py-2 pr-3">Area</th>
                        <th className="py-2 pr-3">Amount</th>
                        <th className="py-2 pr-3">Last Txn</th>
                        <th className="py-2 pr-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {app.udhaar.map((u) => (
                        <tr key={u.id} className="border-b border-slate-100">
                          <td className="py-2 pr-3 text-slate-900">{u.customerName}</td>
                          <td className="py-2 pr-3 text-slate-600">{u.area}</td>
                          <td className="py-2 pr-3 tabular-nums text-slate-900">{fmtINR(u.amount)}</td>
                          <td className="py-2 pr-3 tabular-nums text-slate-600">{u.lastTxn}</td>
                          <td className="py-2 pr-3">
                            <div className="flex gap-2">
                              <button onClick={() => app.recordUdhaarPayment(u.id, 500)} className="px-2 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-[11px]">Record Payment</button>
                              <button className="px-2 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-[11px]">Send UPI Link</button>
                            </div>
                          </td>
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

      {/* Compare Modal */}
      <Modal open={showCompare} title="Before vs After Legacy ERP" onClose={() => setShowCompare(false)}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-slate-200 p-4">
            <div className="text-sm font-semibold text-slate-900 mb-2">Legacy Pharmacy Software</div>
            <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
              <li>Peak-hour freezes and slow billing during 6–9 PM rush.</li>
              <li>Manual CSV entry, prone to mistakes and delays.</li>
              <li>Missed expiry tracking leads to dead stock losses.</li>
              <li>Paper registers for udhaar and delivery follow-ups.</li>
            </ul>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4">
            <div className="text-sm font-semibold text-emerald-900 mb-2">MedFlow (This Prototype)</div>
            <ul className="space-y-2 text-sm text-emerald-900 list-disc pl-5">
              <li>Local-first actions in 0ms with offline queue support.</li>
              <li>1-click sample invoice importer with staging review.</li>
              <li>FEFO + expiry countdown badges and alerts.</li>
              <li>WhatsApp reminders, delivery board, and digital receipts.</li>
            </ul>
          </div>
        </div>
      </Modal>

      {/* Mobile Drawer */}
      <Modal open={showMobile} title="Owner Mobile View (Preview)" onClose={() => setShowMobile(false)}>
        <div className="flex justify-center">
          <div className="w-[360px] rounded-[28px] border border-slate-300 bg-white shadow-xl p-3">
            <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="text-xs text-slate-500">MedFlow Owner</div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-500">Today Sales</div>
                <div className="text-xl font-semibold text-slate-900 tabular-nums">{fmtINR(revenueToday)}</div>
                <div className="text-[11px] text-emerald-700">+14.2% vs yesterday</div>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                <div className="text-[11px] text-rose-700">Critical Stock Alerts</div>
                <div className="text-sm font-medium text-rose-900 mt-1">{criticalExpiries.length} batches expiring in &lt; 30d</div>
                <div className="text-[11px] text-rose-700">{fmtINR(criticalValueAtRisk)} at risk</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-500">Pending Udhaar</div>
                <div className="text-sm font-semibold text-slate-900 tabular-nums">{fmtINR(pendingUdhaar)}</div>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Receipt Modal */}
      <Modal open={!!showReceipt} title="WhatsApp Digital Receipt Preview" onClose={() => setShowReceipt(null)}>
        {showReceipt && (
          <div className="space-y-4">
            <div className="rounded-md border border-slate-200 p-4">
              <div className="text-sm font-semibold text-slate-900">MedFlow Pharmacy</div>
              <div className="text-[11px] text-slate-500">{app.selectedStore.name}</div>
              <div className="mt-3 text-xs text-slate-600 space-y-1">
                <div>Bill ID: <span className="tabular-nums">{showReceipt.id}</span></div>
                <div>Date: <span className="tabular-nums">{new Date(showReceipt.createdAt).toLocaleString()}</span></div>
                <div>Payment: {showReceipt.paymentMode}</div>
              </div>
              <div className="mt-3 border-t border-slate-200 pt-3 space-y-1 text-sm">
                {showReceipt.lines.map((l) => (
                  <div key={l.itemId} className="flex justify-between">
                    <span className="text-slate-700">{l.brand} × {l.qty}</span>
                    <span className="tabular-nums text-slate-900">{fmtINR(l.lineTotal)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 border-t border-slate-200 pt-3 text-sm space-y-1">
                <div className="flex justify-between"><span className="text-slate-600">GST</span><span className="tabular-nums">{fmtINR(Math.round(showReceipt.gstTotal))}</span></div>
                <div className="flex justify-between font-semibold"><span>Total</span><span className="tabular-nums">{fmtINR(Math.round(showReceipt.total))}</span></div>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={scheduleRefill} onChange={(e) => setScheduleRefill(e.target.checked)} />
              Schedule 30-Day Chronic Refill Reminder
            </label>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowReceipt(null)} className="px-3 py-2 rounded-md border border-slate-200 text-sm hover:bg-slate-50">Close</button>
              <button onClick={() => setShowReceipt(null)} className="px-3 py-2 rounded-md bg-emerald-600 text-white text-sm hover:bg-emerald-700">Send via WhatsApp (Demo)</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
