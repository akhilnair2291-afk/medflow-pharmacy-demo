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
  RotateCcw,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import type { Bill, BillLine, Delivery, InventoryItem, ImportRow } from "@/lib/types";

const fmtINR = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

function daysUntil(dateStr: string, todayStr?: string) {
  const today = todayStr ? new Date(todayStr + "T00:00:00") : new Date();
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
    <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-3 sm:p-4">
      <div className="w-[95vw] max-w-lg sm:max-w-5xl max-h-[88vh] overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-xl backdrop-blur-md">
        <div className="h-12 px-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
          <div className="text-sm font-semibold text-[var(--text-primary)] truncate">{title}</div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-md min-w-[40px] min-h-[40px] grid place-items-center">
            <X className="h-4 w-4 text-[var(--text-secondary)]" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

function Card({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="text-sm font-semibold text-[var(--text-primary)]">{title}</div>
        {right}
      </div>
      {children}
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


  const [posQuery, setPosQuery] = useState("");
  const [posCart, setPosCart] = useState<BillLine[]>([]);
  const [paymentMode, setPaymentMode] = useState<"UPI" | "Cash" | "Credit">("UPI");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [showReceipt, setShowReceipt] = useState<Bill | null>(null);
  const [scheduleRefill, setScheduleRefill] = useState(true);
  const [showAddMed, setShowAddMed] = useState(false);
  const [addMedMsg, setAddMedMsg] = useState("");
  const [medForm, setMedForm] = useState({
    brand: "",
    salt: "",
    barcode: "",
    mrp: "",
    gstPct: "12",
    stock: "",
    batch: "",
    expiry: "",
    rack: "",
  });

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

  type StoreProfileKey = "wellness-forever" | "united-pharmacy" | "zeno-health" | "green-medical" | "regal-medical" | "golden-chemist";
  const storeProfilesConfig: Record<StoreProfileKey, {
    revenueBase: number;
    revenueNote: string;
    billsBase: number;
    billsNote: string;
    hourly: { hour: string; today: number; yesterday: number }[];
    salesMix: { name: string; value: number; color: string }[];
    payMix: { name: string; value: number; color: string }[];
  }> = {
    "wellness-forever": {
      revenueBase: 68450,
      revenueNote: "+18.4% vs yesterday",
      billsBase: 312,
      billsNote: "Avg checkout: 19 sec • Peak: 8–11 PM",
      hourly: [
        { hour: "8 AM", today: 22, yesterday: 18 },
        { hour: "9 AM", today: 28, yesterday: 24 },
        { hour: "10 AM", today: 35, yesterday: 30 },
        { hour: "11 AM", today: 52, yesterday: 46 },
        { hour: "12 PM", today: 44, yesterday: 40 },
        { hour: "1 PM", today: 30, yesterday: 28 },
        { hour: "4 PM", today: 26, yesterday: 22 },
        { hour: "5 PM", today: 34, yesterday: 30 },
        { hour: "6 PM", today: 46, yesterday: 40 },
        { hour: "7 PM", today: 56, yesterday: 50 },
        { hour: "8 PM", today: 62, yesterday: 54 },
        { hour: "9 PM", today: 60, yesterday: 52 },
        { hour: "10 PM", today: 58, yesterday: 50 },
        { hour: "11 PM", today: 50, yesterday: 44 },
      ],
      salesMix: [
        { name: "Chronic", value: 42, color: "#3b82f6" },
        { name: "Acute/OTC", value: 35, color: "#06b6d4" },
        { name: "Wellness", value: 23, color: "#f59e0b" },
      ],
      payMix: [
        { name: "UPI", value: 64, color: "#3b82f6" },
        { name: "Cash", value: 28, color: "#64748b" },
        { name: "Credit", value: 8, color: "#f43f5e" },
      ],
    },
    "united-pharmacy": {
      revenueBase: 48920,
      revenueNote: "+14.2% vs yesterday",
      billsBase: 184,
      billsNote: "Avg checkout: 22 sec • Peak: 6–9 PM",
      hourly: [
        { hour: "8 AM", today: 10, yesterday: 8 },
        { hour: "9 AM", today: 14, yesterday: 12 },
        { hour: "10 AM", today: 18, yesterday: 16 },
        { hour: "11 AM", today: 22, yesterday: 20 },
        { hour: "12 PM", today: 20, yesterday: 18 },
        { hour: "1 PM", today: 16, yesterday: 14 },
        { hour: "4 PM", today: 18, yesterday: 16 },
        { hour: "5 PM", today: 26, yesterday: 22 },
        { hour: "6 PM", today: 42, yesterday: 36 },
        { hour: "7 PM", today: 50, yesterday: 44 },
        { hour: "8 PM", today: 54, yesterday: 46 },
        { hour: "9:30 PM", today: 40, yesterday: 34 },
      ],
      salesMix: [
        { name: "Acute/OTC", value: 46, color: "#3b82f6" },
        { name: "Chronic", value: 38, color: "#06b6d4" },
        { name: "Wellness", value: 16, color: "#f59e0b" },
      ],
      payMix: [
        { name: "UPI", value: 58, color: "#3b82f6" },
        { name: "Cash", value: 30, color: "#64748b" },
        { name: "Credit", value: 12, color: "#f43f5e" },
      ],
    },
    "zeno-health": {
      revenueBase: 39600,
      revenueNote: "+12.1% vs yesterday",
      billsBase: 220,
      billsNote: "Avg checkout: 21 sec • Peak: 10 AM–1 PM, 6–8 PM",
      hourly: [
        { hour: "8 AM", today: 18, yesterday: 15 },
        { hour: "9 AM", today: 26, yesterday: 22 },
        { hour: "10 AM", today: 38, yesterday: 32 },
        { hour: "11 AM", today: 44, yesterday: 38 },
        { hour: "12 PM", today: 40, yesterday: 35 },
        { hour: "1 PM", today: 28, yesterday: 24 },
        { hour: "4 PM", today: 22, yesterday: 18 },
        { hour: "5 PM", today: 30, yesterday: 26 },
        { hour: "6 PM", today: 42, yesterday: 36 },
        { hour: "7 PM", today: 46, yesterday: 40 },
        { hour: "8 PM", today: 38, yesterday: 34 },
      ],
      salesMix: [
        { name: "Chronic", value: 58, color: "#3b82f6" },
        { name: "Acute/OTC", value: 28, color: "#06b6d4" },
        { name: "Wellness", value: 14, color: "#f59e0b" },
      ],
      payMix: [
        { name: "UPI", value: 62, color: "#3b82f6" },
        { name: "Cash", value: 26, color: "#64748b" },
        { name: "Credit", value: 12, color: "#f43f5e" },
      ],
    },
    "green-medical": {
      revenueBase: 21340,
      revenueNote: "+9.6% vs yesterday",
      billsBase: 96,
      billsNote: "Avg checkout: 25 sec • Peak: 7–9 PM",
      hourly: [
        { hour: "8 AM", today: 6, yesterday: 5 },
        { hour: "9 AM", today: 12, yesterday: 10 },
        { hour: "10 AM", today: 16, yesterday: 14 },
        { hour: "11 AM", today: 18, yesterday: 16 },
        { hour: "12 PM", today: 14, yesterday: 12 },
        { hour: "1 PM", today: 8, yesterday: 7 },
        { hour: "4 PM", today: 6, yesterday: 5 },
        { hour: "5 PM", today: 10, yesterday: 8 },
        { hour: "6 PM", today: 12, yesterday: 10 },
        { hour: "7 PM", today: 18, yesterday: 15 },
        { hour: "8 PM", today: 20, yesterday: 17 },
        { hour: "9 PM", today: 14, yesterday: 12 },
      ],
      salesMix: [
        { name: "Chronic", value: 52, color: "#3b82f6" },
        { name: "Acute/OTC", value: 36, color: "#06b6d4" },
        { name: "Wellness", value: 12, color: "#f59e0b" },
      ],
      payMix: [
        { name: "UPI", value: 44, color: "#3b82f6" },
        { name: "Cash", value: 38, color: "#64748b" },
        { name: "Credit", value: 18, color: "#f43f5e" },
      ],
    },
    "regal-medical": {
      revenueBase: 34180,
      revenueNote: "+11.0% vs yesterday",
      billsBase: 155,
      billsNote: "Avg checkout: 23 sec • Peak: 11 AM–2 PM, 7–9 PM",
      hourly: [
        { hour: "8 AM", today: 8, yesterday: 6 },
        { hour: "9 AM", today: 14, yesterday: 12 },
        { hour: "10 AM", today: 20, yesterday: 18 },
        { hour: "11 AM", today: 28, yesterday: 24 },
        { hour: "12 PM", today: 30, yesterday: 26 },
        { hour: "1 PM", today: 26, yesterday: 22 },
        { hour: "2 PM", today: 18, yesterday: 16 },
        { hour: "5 PM", today: 16, yesterday: 14 },
        { hour: "6 PM", today: 22, yesterday: 18 },
        { hour: "7 PM", today: 28, yesterday: 24 },
        { hour: "8 PM", today: 30, yesterday: 26 },
        { hour: "9 PM", today: 20, yesterday: 18 },
      ],
      salesMix: [
        { name: "Acute/OTC", value: 44, color: "#3b82f6" },
        { name: "Chronic", value: 40, color: "#06b6d4" },
        { name: "Wellness", value: 16, color: "#f59e0b" },
      ],
      payMix: [
        { name: "UPI", value: 56, color: "#3b82f6" },
        { name: "Cash", value: 32, color: "#64748b" },
        { name: "Credit", value: 12, color: "#f43f5e" },
      ],
    },
    "golden-chemist": {
      revenueBase: 18750,
      revenueNote: "+7.8% vs yesterday",
      billsBase: 88,
      billsNote: "Avg checkout: 28 sec • Peak: 6–9 PM",
      hourly: [
        { hour: "8 AM", today: 4, yesterday: 4 },
        { hour: "9 AM", today: 8, yesterday: 6 },
        { hour: "10 AM", today: 10, yesterday: 8 },
        { hour: "11 AM", today: 12, yesterday: 10 },
        { hour: "12 PM", today: 10, yesterday: 8 },
        { hour: "1 PM", today: 6, yesterday: 5 },
        { hour: "4 PM", today: 6, yesterday: 5 },
        { hour: "5 PM", today: 10, yesterday: 8 },
        { hour: "6 PM", today: 14, yesterday: 12 },
        { hour: "7 PM", today: 18, yesterday: 15 },
        { hour: "8 PM", today: 16, yesterday: 14 },
        { hour: "9 PM", today: 10, yesterday: 8 },
      ],
      salesMix: [
        { name: "Chronic", value: 48, color: "#3b82f6" },
        { name: "Acute/OTC", value: 38, color: "#06b6d4" },
        { name: "Wellness", value: 14, color: "#f59e0b" },
      ],
      payMix: [
        { name: "UPI", value: 40, color: "#3b82f6" },
        { name: "Cash", value: 42, color: "#64748b" },
        { name: "Credit", value: 18, color: "#f43f5e" },
      ],
    },
  };
  const storeKey = (app.selectedStoreId as StoreProfileKey) in storeProfilesConfig ? (app.selectedStoreId as StoreProfileKey) : "united-pharmacy";
  const profileCfg = storeProfilesConfig[storeKey];
  const revenueToday = mounted ? profileCfg.revenueBase + todayBills.reduce((s, b) => s + b.total, 0) : profileCfg.revenueBase;
  const billsCountToday = mounted
    ? profileCfg.billsBase + todayBills.length + app.pendingQueue.filter((b) => b.createdAt.slice(0, 10) === todayStr).length
    : profileCfg.billsBase;

  const hourlyData = useMemo(() => {
    const base = profileCfg.hourly.map((h) => ({ hour: h.hour, today: h.today, yesterday: h.yesterday, bills: h.today }));
    if (base.length === 0) return base;
    const extraBills = Math.max(0, billsCountToday - profileCfg.billsBase);
    if (extraBills <= 0) return base;
    const idx = base.length - 1;
    const bumped = [...base];
    bumped[idx] = { ...bumped[idx], today: bumped[idx].today + extraBills, bills: bumped[idx].bills + extraBills };
    return bumped;
  }, [profileCfg.hourly, billsCountToday, profileCfg.billsBase]);

  const salesMix = profileCfg.salesMix;
  const payMix = profileCfg.payMix;

  const criticalExpiries = useMemo(() => {
    if (!mounted) return [];
    return app.inventory
      .map((it) => ({ ...it, d: daysUntil(it.expiry, todayStr) }))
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
  const pendingCredit = app.credit.reduce((s, u) => s + u.amount, 0);
  const activeDeliveries = app.deliveries.filter((d) => d.status !== "Delivered").length;

  const cartQtyByItemId = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of posCart) m.set(l.itemId, (m.get(l.itemId) ?? 0) + l.qty);
    return m;
  }, [posCart]);

  const posResults = useMemo(() => {
    const q = posQuery.trim().toLowerCase();
    const list = q
      ? app.inventory.filter(
          (it) =>
            it.brand.toLowerCase().includes(q) ||
            it.salt.toLowerCase().includes(q) ||
            (it.barcode ?? "").toLowerCase().includes(q)
        )
      : app.inventory.slice(0, 8);
    return list;
  }, [posQuery, app.inventory]);

  const augmentin = app.inventory.find((i) => i.brand === "Augmentin 625 Duo");
  const showSubstituteBanner = posQuery.toLowerCase().includes("augmentin") || posCart.some((l) => l.brand === "Augmentin 625 Duo");
  const substitutes = useMemo(
    () => app.inventory.filter((i) => {
      const inCart = cartQtyByItemId.get(i.id) ?? 0;
      return i.salt.toLowerCase().includes("amoxycillin") && i.stock - inCart > 0;
    }),
    [app.inventory, cartQtyByItemId]
  );

  const addToCart = (item: InventoryItem) => {
    const inCart = cartQtyByItemId.get(item.id) ?? 0;
    const available = item.stock - inCart;
    if (available <= 0) return;
    setPosCart((prev) => {
      const existing = prev.find((l) => l.itemId === item.id);
      if (existing) {
        return prev.map((l) => (l.itemId === item.id ? { ...l, qty: l.qty + 1, lineTotal: (l.qty + 1) * l.mrp } : l));
      }
      const gst = item.gstPct ?? 12;
      const half = gst / 2;
      return [
        ...prev,
        {
          itemId: item.id,
          brand: item.brand,
          salt: item.salt,
          batch: item.batch,
          qty: 1,
          mrp: item.mrp,
          cgstPct: half,
          sgstPct: half,
          lineTotal: item.mrp,
        },
      ];
    });
  };

  const decCartItem = (itemId: string) => {
    setPosCart((prev) => {
      const found = prev.find((l) => l.itemId === itemId);
      if (!found) return prev;
      if (found.qty <= 1) return prev.filter((l) => l.itemId !== itemId);
      return prev.map((l) => (l.itemId === itemId ? { ...l, qty: l.qty - 1, lineTotal: (l.qty - 1) * l.mrp } : l));
    });
  };
  const incCartItem = (itemId: string) => {
    const item = app.inventory.find((i) => i.id === itemId);
    if (!item) return;
    const inCart = cartQtyByItemId.get(itemId) ?? 0;
    if (inCart >= item.stock) return;
    setPosCart((prev) => prev.map((l) => (l.itemId === itemId ? { ...l, qty: l.qty + 1, lineTotal: (l.qty + 1) * l.mrp } : l)));
  };
  const removeCartItem = (itemId: string) => setPosCart((prev) => prev.filter((l) => l.itemId !== itemId));

  const cartSubtotal = posCart.reduce((s, l) => s + l.lineTotal, 0);
  const gstTotal = posCart.reduce((s, l) => s + (l.lineTotal * (l.cgstPct + l.sgstPct)) / 100, 0);
  const cartTotal = cartSubtotal + gstTotal;

  const completeBill = () => {
    if (posCart.length === 0) return;
    const now = new Date();
    const createdAt = mounted ? new Date().toISOString() : `${todayStr}T${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}:${String(now.getSeconds()).padStart(2,"0")}.000Z`;
    const bill: Bill = {
      id: `BILL-${mounted ? Date.now() : Date.now()}`,
      createdAt,
      lines: posCart,
      subtotal: cartSubtotal,
      gstTotal,
      total: cartTotal,
      paymentMode,
      customerName: customerName.trim() || undefined,
    };
    app.addBill(bill);
    const phone = posCustomerPhone.trim();
    setShowReceipt({ ...bill, customerName: customerName.trim() || (phone ? `+91 ${phone}` : undefined) } as Bill);
    (setShowReceipt as any)((b: any) => ({ ...b, __phone: phone ? `+91 ${phone}` : "" }));
    setPosCart([]);
    setCustomerName("");
    setPosCustomerPhone("");
  };

  const resetCart = () => {
    setPosCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setPosCustomerPhone("");
  };
  const [showMobileBill, setShowMobileBill] = useState(false);
  const [posCustomerPhone, setPosCustomerPhone] = useState("");

  const submitAddMedicine = () => {
    const brand = medForm.brand.trim();
    const salt = medForm.salt.trim();
    const mrp = Number(medForm.mrp);
    const stock = Number(medForm.stock);
    const batch = medForm.batch.trim();
    const expiry = medForm.expiry.trim();
    const rack = medForm.rack.trim();
    if (!brand || !salt || !batch || !expiry || !rack || !Number.isFinite(mrp) || mrp <= 0 || !Number.isInteger(stock) || stock < 0) {
      setAddMedMsg("Please fill all required fields with valid values.");
      setTimeout(() => setAddMedMsg(""), 2500);
      return;
    }
    app.addInventoryItem({
      brand,
      salt,
      barcode: medForm.barcode.trim() || `MED-${Math.floor(1000 + Math.random() * 9000)}`,
      mrp,
      gstPct: Number(medForm.gstPct) || 12,
      stock,
      batch,
      expiry,
      rack,
    });
    setMedForm({ brand: "", salt: "", barcode: "", mrp: "", gstPct: "12", stock: "", batch: "", expiry: "", rack: "" });
    setShowAddMed(false);
    setAddMedMsg("Medicine added successfully.");
    setTimeout(() => setAddMedMsg(""), 2500);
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
      <Sidebar active={active} onChange={setActive} collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} mobileCartCount={posCart.reduce((s,l)=>s+l.qty,0)} />
      <div className="flex-1 min-w-0 pb-24 md:pb-0">
        <TopBar />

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
                  { title: "Today's Revenue", value: mounted ? fmtINR(revenueToday) : fmtINR(profileCfg.revenueBase), note: profileCfg.revenueNote, tone: "blue" },
                  { title: "Bills Processed Today", value: mounted ? String(billsCountToday) : String(profileCfg.billsBase), note: profileCfg.billsNote, tone: "slate" },
                  { title: "Critical Expiries (< 30d)", value: mounted ? `${criticalExpiries.length} Batches` : "4 Batches", note: mounted ? `${fmtINR(criticalValueAtRisk)} at risk` : "₹6,450 at risk", tone: "rose", onClick: () => setActive("inventory") },
                  { title: "Stockout & Low Stock", value: mounted ? `${lowOrOut.length} SKUs` : "5 SKUs", note: mounted ? `${saltSubstitutesReady} Salt Substitutes Ready` : "3 Salt Substitutes Ready", tone: "amber" },
                  { title: "WhatsApp Digital Share", value: `${digitalSharePct}%`, note: `${refillsDue} Chronic Refills Due`, tone: "blue" },
                  { title: "Pending Credit & Deliveries", value: fmtINR(pendingCredit), note: `${activeDeliveries} Active Home Deliveries`, tone: "slate" },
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
                    <div className={cn("mt-1 text-[11px]", k.tone === "blue" && "text-blue-600 dark:text-blue-400", k.tone === "rose" && "text-rose-600 dark:text-rose-300", k.tone === "amber" && "text-amber-600 dark:text-amber-300", k.tone === "slate" && "text-[var(--text-secondary)]")}>{k.note}</div>
                  </button>
                ))}
              </div>

              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">Hourly Revenue & Peak-Rush Flow</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Today vs yesterday (₹) with live rush boost.</div>
                  </div>
                  <div className="text-[11px] px-2 py-1 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400">Live</div>
                </div>
                <div className="h-64 mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={hourlyData}>
                      <defs>
                        <linearGradient id="todayAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                      <XAxis dataKey="hour" tick={{ fontSize: 10, fill: "var(--text-secondary)" }} />
                      <YAxis tick={{ fontSize: 10, fill: "var(--text-secondary)" }} tickFormatter={(v)=>`₹${Number(v).toLocaleString("en-IN")}`} width={64} />
                      <Tooltip
                        contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-hairline)", borderRadius: 8 }}
                        formatter={(value: any, name: any) => {
                          if (name === "today") return [`₹${Number(value).toLocaleString("en-IN")}`, "Today Live ₹"];
                          if (name === "yesterday") return [`₹${Number(value).toLocaleString("en-IN")}`, "Yesterday ₹"];
                          return [value, name];
                        }}
                        labelStyle={{ color: "var(--text-secondary)" }}
                      />
                      <Area type="monotone" dataKey="yesterday" stroke="#64748b" strokeDasharray="4 4" fill="none" strokeWidth={2} dot={false} />
                      <Area type="monotone" dataKey="today" stroke="#3b82f6" strokeWidth={2.5} fill="url(#todayAreaGrad)" activeDot={{ r: 5, fill: "#3b82f6" }} />
                    </AreaChart>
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
                  <button onClick={() => setActive("whatsapp")} className="text-left rounded-md border border-blue-500/30 bg-blue-500/10 p-3 hover:bg-blue-500/20 transition-colors group">
                    <div className="flex items-center justify-between text-blue-700 dark:text-blue-300 text-sm font-medium">
                      <span className="flex items-center gap-2"><Send className="h-4 w-4" /> Send WhatsApp Refill Reminders</span>
                      <ArrowUpRight className="h-4 w-4 opacity-70 group-hover:opacity-100" />
                    </div>
                    <div className="text-[11px] text-blue-700/80 dark:text-blue-300/80 mt-1">Recover chronic revenue in 1 click.</div>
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
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-sm text-[var(--text-secondary)]">
                  <span className="text-[var(--text-primary)] font-medium">Peak-Hour POS</span> • Barcode-first • FEFO
                </div>
                <LiquidButton variant="glass" onClick={() => setActive("inventory")} className="px-3 py-2">
                  Go to Inventory
                </LiquidButton>
              </div>

              {showSubstituteBanner && (
                <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 flex items-start gap-3">
                  <AlertTriangle className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-[var(--text-primary)]">Out of Stock Alert + Substitute Suggestion</div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                      {augmentin && augmentin.stock === 0
                        ? "Augmentin 625 Duo is out of stock. Suggest salt-matched alternatives (same salt: Amoxycillin + Clavulanic Acid)."
                        : "Check salt-matched substitutes if your searched item is unavailable."}
                    </div>
                    {substitutes.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {substitutes.map((s2) => (
                          <button
                            key={s2.id}
                            onClick={() => addToCart(s2)}
                            className="px-2 py-1 rounded-md border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-sm text-blue-700 dark:text-blue-300"
                          >
                            Add {s2.brand} ({s2.stock} left)
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <Card
                    title="Medicine Search (Barcode / Name / Salt)"
                    right={
                      <div className="hidden sm:flex items-center gap-2 text-[11px] text-[var(--text-secondary)] font-mono">
                        <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-white/5">Barcode-first POS</span>
                        <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-white/5">FEFO</span>
                      </div>
                    }
                  >
                    <div className="relative">
                      <Search className="h-4 w-4 text-[var(--text-secondary)] absolute left-3 top-3" />
                      <input
                        id="pos-search"
                        value={posQuery}
                        onChange={(e) => setPosQuery(e.target.value)}
                        placeholder="Search brand / salt / scan barcode…"
                        className="w-full h-11 pl-9 pr-3 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
                      />
                    </div>

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {posResults.map((it) => {
                        const inCart = cartQtyByItemId.get(it.id) ?? 0;
                        const available = it.stock - inCart;
                        const d = daysUntil(it.expiry, todayStr);
                        const fefoSoon = d <= 30;
                        return (
                          <div key={it.id} className={cn("rounded-md border p-3 bg-[var(--bg-canvas)]", available <= 0 ? "opacity-60 border-[var(--border-hairline)]" : "border-[var(--border-hairline)]")}> 
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-[var(--text-primary)] truncate">{it.brand}</div>
                                <div className="text-[11px] text-[var(--text-secondary)] truncate">{it.salt}</div>
                                <div className="mt-1 text-[11px] text-[var(--text-secondary)] tabular-nums">Batch {it.batch} • Rack {it.rack} • Exp {it.expiry}</div>
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">{fmtINR(it.mrp)}</div>
                                <div className={cn("text-[11px] tabular-nums", available <= 0 ? "text-rose-600 dark:text-rose-300" : "text-[var(--text-secondary)]")}>{available <= 0 ? "Out of Stock" : `Available: ${available}`}</div>
                              </div>
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-2">
                              {fefoSoon ? (
                                <span className="px-2 py-0.5 rounded-full border border-amber-300/40 text-amber-600 dark:text-amber-300 text-[11px]">FEFO • {d}d</span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full border border-[var(--border-hairline)] text-[var(--text-secondary)] text-[11px]">In Stock</span>
                              )}
                              <LiquidButton variant="primary" className="px-3 py-2 text-sm min-h-[44px]" onClick={() => addToCart(it)} disabled={available <= 0}>
                                {available <= 0 ? "Unavailable" : "Add to Bill"}
                              </LiquidButton>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                </div>

                <div className="hidden lg:block">
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-[var(--text-primary)]">Current Bill</div>
                      <LiquidButton variant="danger" onClick={resetCart} disabled={posCart.length === 0} className="px-2 py-1 text-xs">
                        <RotateCcw className="h-3.5 w-3.5" /> Reset Cart
                      </LiquidButton>
                    </div>
                    <div className="mt-3 space-y-2">
                      {posCart.length === 0 && <div className="text-sm text-[var(--text-secondary)]">No items added yet.</div>}
                      {posCart.map((l) => {
                        const inv = app.inventory.find((i) => i.id === l.itemId);
                        const canInc = inv ? (cartQtyByItemId.get(l.itemId) ?? 0) < inv.stock : false;
                        return (
                          <div key={l.itemId} className="flex items-center justify-between border border-[var(--border-hairline)] rounded-md px-3 py-2 gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="text-sm text-[var(--text-primary)] truncate">{l.brand}</div>
                              <div className="text-[11px] text-[var(--text-secondary)]">{l.batch} • {fmtINR(l.mrp)}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button onClick={() => decCartItem(l.itemId)} className="px-2 py-1 border border-[var(--border-hairline)] rounded-md min-w-[36px] min-h-[36px]">-</button>
                              <span className="tabular-nums text-sm w-6 text-center">{l.qty}</span>
                              <button onClick={() => incCartItem(l.itemId)} disabled={!canInc} className="px-2 py-1 border border-[var(--border-hairline)] rounded-md disabled:opacity-40 min-w-[36px] min-h-[36px]">+</button>
                              <button onClick={() => removeCartItem(l.itemId)} className="px-2 py-1 text-rose-600 dark:text-rose-300 min-w-[36px] min-h-[36px]">✕</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 border-t border-[var(--border-hairline)] pt-3 space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Subtotal</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(cartSubtotal)}</span></div>
                      <div className="flex justify-between"><span className="text-[var(--text-secondary)]">GST (split CGST+SGST)</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(gstTotal)}</span></div>
                      <div className="flex justify-between font-semibold"><span className="text-[var(--text-primary)]">Total</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(cartTotal)}</span></div>
                    </div>

                    <div className="mt-4 space-y-2">
                      <label className="text-[11px] text-[var(--text-secondary)]">Customer (optional)</label>
                      <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="Walk-in / Name" />
                      <label className="text-[11px] text-[var(--text-secondary)]">Customer WhatsApp Number</label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-[var(--border-hairline)] bg-white/5 text-[var(--text-secondary)] text-sm">+91</span>
                        <input value={posCustomerPhone} onChange={(e) => setPosCustomerPhone(e.target.value)} className="w-full px-3 py-2 rounded-r-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="9xxxxxxxxx" />
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="text-[11px] text-[var(--text-secondary)] mb-2">Payment Mode</div>
                      <div className="grid grid-cols-3 gap-2">
                        {(["UPI", "Cash", "Credit"] as const).map((m) => (
                          <button
                            key={m}
                            onClick={() => setPaymentMode(m)}
                            className={cn(
                              "px-2 py-2 rounded-md border text-sm min-h-[44px]",
                              paymentMode === m ? "border-blue-500/50 bg-blue-500/12 text-blue-600 dark:text-blue-400" : "border-[var(--border-hairline)] text-[var(--text-secondary)]"
                            )}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <LiquidButton variant="primary" onClick={completeBill} disabled={posCart.length === 0} className="mt-4 w-full min-h-[44px]">
                      <CheckCircle2 className="h-4 w-4" /> Complete Bill & Send on WhatsApp
                    </LiquidButton>
                  </div>
                </div>
              </div>

              {posCart.length > 0 && (
                <div className="lg:hidden fixed bottom-16 inset-x-3 z-40 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 backdrop-blur-xl shadow-xl p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm text-[var(--text-primary)]">
                      <span className="font-semibold">{posCart.reduce((s,l)=>s+l.qty,0)} Items</span>
                      <span className="text-[var(--text-secondary)]"> • </span>
                      <span className="font-semibold">{fmtINR(cartTotal)}</span>
                    </div>
                    <LiquidButton variant="primary" onClick={() => setShowMobileBill(true)} className="px-3 py-2 text-sm min-h-[44px]">
                      View Bill
                    </LiquidButton>
                  </div>
                </div>
              )}

              {showMobileBill && (
                <div className="lg:hidden fixed inset-0 z-[70]">
                  <button className="absolute inset-0 bg-black/40" onClick={() => setShowMobileBill(false)} aria-label="Close bill" />
                  <div className="absolute bottom-0 inset-x-0 rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] backdrop-blur-xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] max-h-[88vh] overflow-y-auto">
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-sm font-semibold text-[var(--text-primary)]">Current Bill</div>
                      <div className="flex items-center gap-2">
                        <LiquidButton variant="danger" onClick={() => { resetCart(); }} disabled={posCart.length === 0} className="px-2 py-1 text-xs">
                          Reset Cart
                        </LiquidButton>
                        <button onClick={() => setShowMobileBill(false)} className="p-2 rounded-md hover:bg-white/10"><X className="h-4 w-4 text-[var(--text-secondary)]" /></button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {posCart.length === 0 && <div className="text-sm text-[var(--text-secondary)]">No items added yet.</div>}
                      {posCart.map((l) => {
                        const inv = app.inventory.find((i) => i.id === l.itemId);
                        const canInc = inv ? (cartQtyByItemId.get(l.itemId) ?? 0) < inv.stock : false;
                        return (
                          <div key={l.itemId} className="flex items-center justify-between border border-[var(--border-hairline)] rounded-md px-3 py-2 gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="text-sm text-[var(--text-primary)] truncate">{l.brand}</div>
                              <div className="text-[11px] text-[var(--text-secondary)]">{l.batch} • {fmtINR(l.mrp)}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button onClick={() => decCartItem(l.itemId)} className="px-2 py-1 border border-[var(--border-hairline)] rounded-md min-w-[40px] min-h-[40px]">-</button>
                              <span className="tabular-nums text-sm w-6 text-center">{l.qty}</span>
                              <button onClick={() => incCartItem(l.itemId)} disabled={!canInc} className="px-2 py-1 border border-[var(--border-hairline)] rounded-md disabled:opacity-40 min-w-[40px] min-h-[40px]">+</button>
                              <button onClick={() => removeCartItem(l.itemId)} className="px-2 py-1 text-rose-600 dark:text-rose-300 min-w-[40px] min-h-[40px]">✕</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-4 border-t border-[var(--border-hairline)] pt-3 space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Subtotal</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(cartSubtotal)}</span></div>
                      <div className="flex justify-between"><span className="text-[var(--text-secondary)]">GST</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(gstTotal)}</span></div>
                      <div className="flex justify-between font-semibold"><span className="text-[var(--text-primary)]">Total</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(cartTotal)}</span></div>
                    </div>
                    <div className="mt-4 space-y-2">
                      <label className="text-[11px] text-[var(--text-secondary)]">Customer (optional)</label>
                      <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="Walk-in / Name" />
                      <label className="text-[11px] text-[var(--text-secondary)]">+91 WhatsApp</label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-[var(--border-hairline)] bg-white/5 text-[var(--text-secondary)] text-sm">+91</span>
                        <input value={posCustomerPhone} onChange={(e) => setPosCustomerPhone(e.target.value)} className="w-full px-3 py-2 rounded-r-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="9xxxxxxxxx" />
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="text-[11px] text-[var(--text-secondary)] mb-2">Payment Mode</div>
                      <div className="grid grid-cols-3 gap-2">
                        {(["UPI", "Cash", "Credit"] as const).map((m) => (
                          <button
                            key={m}
                            onClick={() => setPaymentMode(m)}
                            className={cn(
                              "px-2 py-2 rounded-md border text-sm min-h-[44px]",
                              paymentMode === m ? "border-blue-500/50 bg-blue-500/12 text-blue-600 dark:text-blue-400" : "border-[var(--border-hairline)] text-[var(--text-secondary)]"
                            )}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                    <LiquidButton variant="primary" onClick={() => { completeBill(); setShowMobileBill(false); }} disabled={posCart.length === 0} className="mt-4 w-full min-h-[44px]">
                      <CheckCircle2 className="h-4 w-4" /> Complete Bill & Send on WhatsApp
                    </LiquidButton>
                  </div>
                </div>
              )}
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
                <div className="flex items-center gap-2 flex-wrap">
                  <LiquidButton variant="glass" onClick={() => { setActive("pos"); setShowAddMed(true); }}>+ Add Medicine</LiquidButton>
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
                <div className="overflow-x-auto -mx-3 px-3 md:mx-0 md:px-0">
                  <table className="w-full text-sm min-w-[760px]">
                    <thead>
                      <tr className="text-left text-[11px] text-[var(--text-secondary)] border-b border-[var(--border-hairline)]">
                        <th className="py-2 pr-3 whitespace-nowrap">Brand</th>
                        <th className="py-2 pr-3 whitespace-nowrap">Salt</th>
                        <th className="py-2 pr-3 whitespace-nowrap">Batch</th>
                        <th className="py-2 pr-3 whitespace-nowrap">Rack</th>
                        <th className="py-2 pr-3 whitespace-nowrap">Expiry</th>
                        <th className="py-2 pr-3 whitespace-nowrap">Stock</th>
                        <th className="py-2 pr-3 whitespace-nowrap">MRP</th>
                        <th className="py-2 pr-3 whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInventory.map((it) => {
                        const d = daysUntil(it.expiry, todayStr);
                        const expBadge = d <= 7 ? "border-rose-300/40 text-rose-600 dark:text-rose-300" : d <= 30 ? "border-amber-300/40 text-amber-600 dark:text-amber-300" : "border-slate-400/40 text-slate-600 dark:text-slate-300";
                        return (
                          <tr key={it.id} className="border-b border-[var(--border-hairline)]">
                            <td className="py-2 pr-3 text-[var(--text-primary)] whitespace-nowrap">{it.brand}</td>
                            <td className="py-2 pr-3 text-[var(--text-secondary)] whitespace-nowrap">{it.salt}</td>
                            <td className="py-2 pr-3 text-[var(--text-secondary)] tabular-nums whitespace-nowrap">{it.batch}</td>
                            <td className="py-2 pr-3 text-[var(--text-secondary)] whitespace-nowrap">{it.rack}</td>
                            <td className="py-2 pr-3 whitespace-nowrap"><span className={cn("px-2 py-0.5 rounded-full border text-[11px] tabular-nums", expBadge)}>{d >= 0 ? `${d}d` : "Expired"}</span></td>
                            <td className="py-2 pr-3 tabular-nums text-[var(--text-primary)] whitespace-nowrap">{it.stock}</td>
                            <td className="py-2 pr-3 tabular-nums text-[var(--text-primary)] whitespace-nowrap">{fmtINR(it.mrp)}</td>
                            <td className="py-2 pr-3 whitespace-nowrap"><div className="flex gap-2"><LiquidButton variant="glass" className="px-2 py-1 text-[11px]">Return</LiquidButton><LiquidButton variant="glass" className="px-2 py-1 text-[11px]">Reorder</LiquidButton></div></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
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
                      ) : (<span className="px-2 py-1 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px]">Sent ✓</span>)}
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
                          <button key={st} onClick={() => app.updateDeliveryStatus(d.id, st)} className={cn("px-2 py-1 rounded-md border text-[11px]", d.status === st ? "border-blue-500/50 bg-blue-500/12 text-blue-600 dark:text-blue-400" : "border-[var(--border-hairline)] text-[var(--text-secondary)]")}>{st}</button>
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
                <div className="text-sm font-semibold text-[var(--text-primary)]">Customer Credit Ledger</div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-left text-[11px] text-[var(--text-secondary)] border-b border-[var(--border-hairline)]"><th className="py-2 pr-3">Customer</th><th className="py-2 pr-3">Area</th><th className="py-2 pr-3">Amount</th><th className="py-2 pr-3">Last Txn</th><th className="py-2 pr-3">Action</th></tr></thead>
                    <tbody>
                      {app.credit.map((u) => (
                        <tr key={u.id} className="border-b border-[var(--border-hairline)]">
                          <td className="py-2 pr-3 text-[var(--text-primary)]">{u.customerName}</td><td className="py-2 pr-3 text-[var(--text-secondary)]">{u.area}</td><td className="py-2 pr-3 tabular-nums text-[var(--text-primary)]">{fmtINR(u.amount)}</td><td className="py-2 pr-3 tabular-nums text-[var(--text-secondary)]">{u.lastTxn}</td>
                          <td className="py-2 pr-3"><div className="flex gap-2"><LiquidButton variant="glass" className="px-2 py-1 text-[11px]" onClick={() => app.recordCreditPayment(u.id, 500)}>Record Payment</LiquidButton><LiquidButton variant="glass" className="px-2 py-1 text-[11px]">Send UPI Link</LiquidButton></div></td>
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





      <Modal open={!!showReceipt} title="WhatsApp Digital Receipt Preview" onClose={() => setShowReceipt(null)}>
        {showReceipt && (
          <div className="space-y-4">
            <div className="rounded-md border border-[var(--border-hairline)] p-4">
              <div className="text-sm font-semibold text-[var(--text-primary)]">MedFlow Pharmacy</div>
              <div className="text-[11px] text-[var(--text-secondary)]">{app.selectedStore.name}</div>
              <div className="mt-3 text-xs text-[var(--text-secondary)] space-y-1">
                <div>Bill ID: <span className="tabular-nums">{showReceipt.id}</span></div>
                <div>Date: <span className="tabular-nums">{new Date(showReceipt.createdAt).toLocaleString()}</span></div>
                <div>Payment: {showReceipt.paymentMode}</div>
                <div>Sending to: <span className="tabular-nums">{customerPhone ? `+91 ${customerPhone}` : (showReceipt.customerName || "Walk-in Customer")}</span></div>
              </div>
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
