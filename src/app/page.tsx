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
  BarChart,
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
import { generateMedicineCode } from "@/lib/utils";

const fmtINR = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

function daysUntil(dateStr: string, todayStr?: string) {
  const base = todayStr && todayStr.length > 0 ? todayStr : "2026-05-09";
  const today = new Date(base + "T00:00:00");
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
  const [doctorName, setDoctorName] = useState("");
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
    if (!q) return app.inventory.slice(0, 8);
    const codeMatches = app.inventory
      .filter((it) => (it.code || "").toLowerCase().startsWith(q) || (it.code || "").toLowerCase() === q)
      .sort((a, b) => (a.code || "").localeCompare(b.code || ""));
    const rest = app.inventory.filter((it) => {
      const code = (it.code || "").toLowerCase();
      if (code.startsWith(q) || code === q) return false;
      return (
        it.brand.toLowerCase().includes(q) ||
        it.salt.toLowerCase().includes(q) ||
        (it.barcode ?? "").toLowerCase().includes(q)
      );
    });
    return [...codeMatches, ...rest].slice(0, 12);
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
    const doc = doctorName.trim();
    const bill: Bill = {
      id: `BILL-${mounted ? Date.now() : Date.now()}`,
      createdAt,
      lines: posCart,
      subtotal: cartSubtotal,
      gstTotal,
      total: cartTotal,
      paymentMode,
      customerName: customerName.trim() || undefined,
      doctorName: doc || undefined,
    };
    app.addBill(bill);
    const phone = posCustomerPhone.trim();
    setShowReceipt({ ...bill, customerName: customerName.trim() || (phone ? `+91 ${phone}` : undefined), doctorName: doc || "Self / OTC" } as Bill);
    setPosCart([]);
    setCustomerName("");
    setDoctorName("");
    setCustomerPhone("");
    setPosCustomerPhone("");
    setShowMobileBill(false);
  };

  const resetCart = () => {
    setPosCart([]);
    setCustomerName("");
    setDoctorName("");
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
    const previewCode = generateMedicineCode(brand || salt, app.inventory.map((i) => i.code).filter(Boolean));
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
    setAddMedMsg(`Added ${brand} • Quick Code: ${previewCode}`);
    setTimeout(() => setAddMedMsg(""), 3000);
  };

  const [invFilter, setInvFilter] = useState<"all" | "exp30" | "low" | "out">("all");
  const [invQuery, setInvQuery] = useState("");
  const filteredInventory = useMemo(() => {
    let list = app.inventory;
    if (invFilter === "exp30") list = list.filter((i) => daysUntil(i.expiry, todayStr) >= 0 && daysUntil(i.expiry, todayStr) <= 30);
    else if (invFilter === "low") list = list.filter((i) => i.stock > 0 && i.stock <= 5);
    else if (invFilter === "out") list = list.filter((i) => i.stock === 0);
    const q = invQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((i) =>
      (i.code || "").toLowerCase().includes(q) ||
      i.brand.toLowerCase().includes(q) ||
      i.salt.toLowerCase().includes(q)
    );
  }, [app.inventory, invFilter, invQuery, todayStr]);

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
    const items = app.importStaging.map((r, idx) => ({
      id: `imp-${Date.now()}-${idx}`,
      code: "",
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

              {/* 3 NEW EXECUTIVE DASHBOARD VISUALIZATIONS (store-dynamic, live via app state) */}
              {(() => {
                const sid = app.selectedStoreId as StoreProfileKey;
                const credit0_7 = app.credit.filter((c) => {
                  const d = daysUntil(c.lastTxn, todayStr);
                  return d <= 7;
                }).reduce((s, c) => s + c.amount, 0);
                const credit8_15 = app.credit.filter((c) => {
                  const d = daysUntil(c.lastTxn, todayStr);
                  return d >= 8 && d <= 15;
                }).reduce((s, c) => s + c.amount, 0);
                const credit15p = app.credit.filter((c) => {
                  const d = daysUntil(c.lastTxn, todayStr);
                  return d > 15;
                }).reduce((s, c) => s + c.amount, 0);

                const substituteByStore: Record<StoreProfileKey, { name: string; saved: number; margin: number }[]> = {
                  "wellness-forever": [
                    { name: "Antibiotics", saved: 18500, margin: 4200 },
                    { name: "Gastro/PPI", saved: 14200, margin: 3100 },
                    { name: "Cardiac/BP", saved: 22100, margin: 5600 },
                    { name: "Diabetic", saved: 19800, margin: 4900 },
                    { name: "Anti-Allergic", saved: 7600, margin: 1800 },
                  ],
                  "united-pharmacy": [
                    { name: "Antibiotics", saved: 26800, margin: 6400 },
                    { name: "Gastro/PPI", saved: 12100, margin: 2600 },
                    { name: "Cardiac/BP", saved: 9400, margin: 2100 },
                    { name: "Diabetic", saved: 8300, margin: 1900 },
                    { name: "Anti-Allergic", saved: 9800, margin: 2200 },
                  ],
                  "zeno-health": [
                    { name: "Antibiotics", saved: 9800, margin: 2200 },
                    { name: "Gastro/PPI", saved: 15400, margin: 3400 },
                    { name: "Cardiac/BP", saved: 26500, margin: 6800 },
                    { name: "Diabetic", saved: 31200, margin: 7900 },
                    { name: "Anti-Allergic", saved: 6400, margin: 1500 },
                  ],
                  "green-medical": [
                    { name: "Antibiotics", saved: 5200, margin: 1100 },
                    { name: "Gastro/PPI", saved: 6100, margin: 1300 },
                    { name: "Cardiac/BP", saved: 8900, margin: 2100 },
                    { name: "Diabetic", saved: 10400, margin: 2500 },
                    { name: "Anti-Allergic", saved: 3100, margin: 700 },
                  ],
                  "regal-medical": [
                    { name: "Antibiotics", saved: 21400, margin: 5100 },
                    { name: "Gastro/PPI", saved: 9800, margin: 2200 },
                    { name: "Cardiac/BP", saved: 12600, margin: 3000 },
                    { name: "Diabetic", saved: 11200, margin: 2700 },
                    { name: "Anti-Allergic", saved: 15400, margin: 3600 },
                  ],
                  "golden-chemist": [
                    { name: "Antibiotics", saved: 6400, margin: 1400 },
                    { name: "Gastro/PPI", saved: 7200, margin: 1600 },
                    { name: "Cardiac/BP", saved: 9800, margin: 2300 },
                    { name: "Diabetic", saved: 8600, margin: 2000 },
                    { name: "Anti-Allergic", saved: 4200, margin: 900 },
                  ],
                };
                const subData = substituteByStore[sid] ?? substituteByStore["united-pharmacy"];
                const totalLostPrevented = subData.reduce((s, x) => s + x.saved, 0);

                const benchByStore: Record<StoreProfileKey, { label: string; medflowSec: number; legacySec: number; legacyLabel: string; peakMed: number; peakLegacy: number; eodMed: string; eodLegacy: string; extraPeak: number }> = {
                  "wellness-forever": { label: "WF Mulund", medflowSec: 19, legacySec: 58, legacyLabel: "Legacy Cloud ERP", peakMed: 190, peakLegacy: 62, eodMed: "8 min", eodLegacy: "42 min", extraPeak: 128 },
                  "united-pharmacy": { label: "United", medflowSec: 22, legacySec: 58, legacyLabel: "Legacy Cloud ERP (peak freeze)", peakMed: 164, peakLegacy: 62, eodMed: "9 min", eodLegacy: "45 min", extraPeak: 102 },
                  "zeno-health": { label: "Zeno Health", medflowSec: 21, legacySec: 49, legacyLabel: "Desktop Billing Software", peakMed: 171, peakLegacy: 73, eodMed: "7 min", eodLegacy: "36 min", extraPeak: 98 },
                  "regal-medical": { label: "Regal", medflowSec: 21, legacySec: 49, legacyLabel: "Desktop Billing Software", peakMed: 171, peakLegacy: 73, eodMed: "8 min", eodLegacy: "38 min", extraPeak: 98 },
                  "green-medical": { label: "Green Medical", medflowSec: 24, legacySec: 75, legacyLabel: "Manual Register / Tally", peakMed: 150, peakLegacy: 48, eodMed: "6 min", eodLegacy: "55 min", extraPeak: 102 },
                  "golden-chemist": { label: "Golden Chemist", medflowSec: 24, legacySec: 75, legacyLabel: "Manual Register / Tally", peakMed: 150, peakLegacy: 48, eodMed: "7 min", eodLegacy: "60 min", extraPeak: 102 },
                };
                const bench = benchByStore[sid] ?? benchByStore["united-pharmacy"];

                const creditAgingData = [
                  { bucket: "0–7 Days", amount: credit0_7, fill: "#3B82F6" },
                  { bucket: "8–15 Days", amount: credit8_15, fill: "#F59E0B" },
                  { bucket: "15+ Days", amount: credit15p, fill: "#F43F5E" },
                ];

                return (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {/* 1) Substitute Revenue & Margin */}
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-mono">SYS.INTELLIGENCE // SUBSTITUTE ENGINE</div>
                      <div className="text-sm font-semibold text-[var(--text-primary)] mt-1">Salt Substitute Revenue & Margin</div>
                      <div className="h-[240px] mt-3">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={subData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                            <XAxis dataKey="name" tick={{ fontSize: 9, fill: "var(--text-secondary)" }} interval={0} angle={-12} textAnchor="end" height={50} />
                            <YAxis tick={{ fontSize: 10, fill: "var(--text-secondary)" }} tickFormatter={(v)=>`₹${Number(v)/1000}k`} width={44} />
                            <Tooltip
                              contentStyle={{ background: "#0A0A0C", border: "1px solid var(--border-hairline)", borderRadius: 8, color: "#FFFFFF" }}
                              formatter={(value: any, name: any) => [`₹${Number(value).toLocaleString("en-IN")}`, name === "saved" ? "Saved Revenue (₹)" : "Net Margin Gained (₹)"]}
                              labelStyle={{ color: "#FFFFFF" }}
                            />
                            <Bar dataKey="saved" name="saved" fill="#3B82F6" radius={[4,4,0,0]} />
                            <Bar dataKey="margin" name="margin" fill="#06B6D4" radius={[4,4,0,0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="mt-2 text-[11px] text-[var(--text-secondary)]">
                        Total Lost Sales Prevented: <span className="text-blue-500 font-medium tabular-nums">{fmtINR(totalLostPrevented)}</span>
                      </div>
                    </div>

                    {/* 2) Checkout Speed vs Legacy */}
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-mono">SYS.BENCHMARK // THROUGHPUT GAIN</div>
                      <div className="text-sm font-semibold text-[var(--text-primary)] mt-1">Checkout Speed & Peak Capacity</div>
                      <div className="mt-3 space-y-3">
                        <div>
                          <div className="flex justify-between text-[11px] text-[var(--text-secondary)] mb-1"><span>Avg Checkout Time</span><span className="tabular-nums">MedFlow {bench.medflowSec}s vs {bench.legacyLabel} {bench.legacySec}s</span></div>
                          <div className="space-y-1">
                            <div className="h-2 rounded bg-slate-700/40 overflow-hidden"><div className="h-full bg-[#3B82F6]" style={{ width: `${Math.min(100, (bench.medflowSec / Math.max(bench.medflowSec, bench.legacySec)) * 100)}%` }} /></div>
                            <div className="h-2 rounded bg-slate-700/40 overflow-hidden"><div className="h-full bg-[#475569]" style={{ width: `${Math.min(100, (bench.legacySec / Math.max(bench.medflowSec, bench.legacySec)) * 100)}%` }} /></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] text-[var(--text-secondary)] mb-1"><span>Peak-Hour Bills/Hr Capacity</span><span className="tabular-nums">{bench.peakMed} vs {bench.peakLegacy}</span></div>
                          <div className="space-y-1">
                            <div className="h-2 rounded bg-slate-700/40 overflow-hidden"><div className="h-full bg-[#3B82F6]" style={{ width: `${Math.min(100, (bench.peakMed / Math.max(bench.peakMed, bench.peakLegacy)) * 100)}%` }} /></div>
                            <div className="h-2 rounded bg-slate-700/40 overflow-hidden"><div className="h-full bg-[#475569]" style={{ width: `${Math.min(100, (bench.peakLegacy / Math.max(bench.peakMed, bench.peakLegacy)) * 100)}%` }} /></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] text-[var(--text-secondary)] mb-1"><span>End-of-Day GST Tally Time</span><span className="tabular-nums">{bench.eodMed} vs {bench.eodLegacy}</span></div>
                          <div className="text-[10px] text-[var(--text-secondary)]">MedFlow <span className="text-blue-500">{bench.eodMed}</span> • Legacy <span className="text-slate-400">{bench.eodLegacy}</span></div>
                        </div>
                        <div className="pt-1">
                          <span className="inline-flex px-2 py-1 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-medium">+{bench.extraPeak} Extra Peak Bills/Hr</span>
                        </div>
                      </div>
                    </div>

                    {/* 3) Credit Aging & UPI Recovery */}
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-mono">SYS.FINANCE // WORKING CAPITAL</div>
                      <div className="text-sm font-semibold text-[var(--text-primary)] mt-1">Credit Aging & UPI Recovery</div>
                      <div className="h-[240px] mt-3">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={creditAgingData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                            <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: "var(--text-secondary)" }} />
                            <YAxis tick={{ fontSize: 10, fill: "var(--text-secondary)" }} tickFormatter={(v)=>`₹${Number(v)/1000}k`} width={44} />
                            <Tooltip
                              contentStyle={{ background: "#0A0A0C", border: "1px solid var(--border-hairline)", borderRadius: 8, color: "#FFFFFF" }}
                              formatter={(value: any) => [`₹${Number(value).toLocaleString("en-IN")}`, "Outstanding (₹)"]}
                              labelStyle={{ color: "#FFFFFF" }}
                            />
                            <Bar dataKey="amount" radius={[4,4,0,0]}>
                              {creditAgingData.map((entry, idx) => (
                                <Cell key={`cell-${idx}`} fill={entry.fill} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="mt-2">
                        <button onClick={() => setActive("gst")} className="text-[11px] text-blue-500 hover:underline">Collect via UPI →</button>
                      </div>
                    </div>
                  </div>
                );
              })()}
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
                        placeholder="Search by Quick Code (e.g., DOL-650, AUG-625), brand, or salt..."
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
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="px-1.5 py-0.5 rounded border border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-mono tabular-nums">{it.code || "—"}</span>
                                  <div className="text-sm font-medium text-[var(--text-primary)] truncate">{it.brand}</div>
                                </div>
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

                    <div className="mt-4 space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] text-[var(--text-secondary)]">Customer (optional)</label>
                          <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="Walk-in / Name" />
                        </div>
                        <div>
                          <label className="text-[11px] text-[var(--text-secondary)]">Dr. Name (Prescriber)</label>
                          <input list="doctor-suggestions-mobile" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="e.g., Dr. Deshmukh / OTC" />
                        </div>
                      </div>
                      <datalist id="doctor-suggestions-mobile">
                        <option value="Dr. Sharma" />
                        <option value="Dr. Kulkarni" />
                        <option value="Dr. Mehta" />
                      </datalist>
                      <div className="flex flex-wrap gap-1.5">
                        {["Dr. Sharma","Dr. Kulkarni","Dr. Mehta"].map((d) => (
                          <button key={d} type="button" onClick={() => setDoctorName(d)} className="px-2 py-1 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px]">{d}</button>
                        ))}
                      </div>
                      <div>
                        <label className="text-[11px] text-[var(--text-secondary)]">Customer WhatsApp Number</label>
                        <div className="mt-1 flex">
                          <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-[var(--border-hairline)] bg-white/5 text-[var(--text-secondary)] text-sm">+91</span>
                          <input value={posCustomerPhone} onChange={(e) => setPosCustomerPhone(e.target.value)} className="w-full px-3 py-2 rounded-r-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="9xxxxxxxxx" />
                        </div>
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
                    <div className="mt-4 space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] text-[var(--text-secondary)]">Customer (optional)</label>
                          <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="Walk-in / Name" />
                        </div>
                        <div>
                          <label className="text-[11px] text-[var(--text-secondary)]">Dr. Name (Prescriber)</label>
                          <input list="doctor-suggestions" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="e.g., Dr. Deshmukh / OTC" />
                        </div>
                      </div>
                      <datalist id="doctor-suggestions">
                        <option value="Dr. Sharma" />
                        <option value="Dr. Kulkarni" />
                        <option value="Dr. Mehta" />
                      </datalist>
                      <div className="flex flex-wrap gap-1.5">
                        {["Dr. Sharma","Dr. Kulkarni","Dr. Mehta"].map((d) => (
                          <button key={d} type="button" onClick={() => setDoctorName(d)} className="px-2 py-1 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px]">{d}</button>
                        ))}
                      </div>
                      <div>
                        <label className="text-[11px] text-[var(--text-secondary)]">+91 WhatsApp</label>
                        <div className="mt-1 flex">
                          <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-[var(--border-hairline)] bg-white/5 text-[var(--text-secondary)] text-sm">+91</span>
                          <input value={posCustomerPhone} onChange={(e) => setPosCustomerPhone(e.target.value)} className="w-full px-3 py-2 rounded-r-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="9xxxxxxxxx" />
                        </div>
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
                  <div className="relative min-w-[220px] flex-1 max-w-md">
                    <Search className="h-4 w-4 text-[var(--text-secondary)] absolute left-2 top-2.5" />
                    <input
                      value={invQuery}
                      onChange={(e) => setInvQuery(e.target.value)}
                      placeholder="Quick Code / brand / salt…"
                      className="w-full h-10 pl-8 pr-2 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
                    />
                  </div>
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
                        <th className="py-2 pr-3 whitespace-nowrap">Quick Code</th>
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
                            <td className="py-2 pr-3 whitespace-nowrap"><span className="px-1.5 py-0.5 rounded border border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-mono tabular-nums">{it.code || "—"}</span></td>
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
                <div>Prescribed By: <span className="text-[var(--text-primary)]">{showReceipt.doctorName || "Self / OTC"}</span></div>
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
