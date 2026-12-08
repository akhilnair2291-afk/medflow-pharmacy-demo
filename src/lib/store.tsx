"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  StoreProfile,
  InventoryItem,
  Bill,
  BillLine,
  Refill,
  Delivery,
  CreditEntry,
  ImportRow,
} from "./types";

type AppState = {
  storeProfiles: StoreProfile[];
  selectedStoreId: string;
  isOnline: boolean;
  inventory: InventoryItem[];
  bills: Bill[];
  pendingQueue: Bill[];
  refills: Refill[];
  deliveries: Delivery[];
  credit: CreditEntry[];
};

type AppContextValue = AppState & {
  selectedStore: StoreProfile;
  setSelectedStoreId: (id: string) => void;
  setIsOnline: (v: boolean) => void;
  addBill: (bill: Bill) => void;
  addInventoryBatch: (items: InventoryItem[]) => void;
  addInventoryItem: (item: Omit<InventoryItem, "id" | "ptr" | "marginPct"> & { ptr?: number; marginPct?: number }) => void;
  markRefillSent: (id: string) => void;
  updateDeliveryStatus: (id: string, status: Delivery["status"]) => void;
  recordCreditPayment: (id: string, amount: number) => void;
  resetDemoData: () => void;
  importStaging: ImportRow[];
  setImportStaging: (rows: ImportRow[]) => void;
};

const STORAGE_KEY = "medflow_demo_state_v1";

const storeProfiles: StoreProfile[] = [
  { id: "wf-mulund", name: "Wellness Forever — Mulund", subtitle: "300+ bills/day" },
  { id: "united", name: "United Pharmacy", subtitle: "300+ bills/day" },
  { id: "green-colony", name: "Green Medical — Collector Colony", subtitle: "50–150 bills/day" },
];

const seedInventory: InventoryItem[] = [
  { id: "i1", brand: "Dolo 650mg", salt: "Paracetamol 650mg", batch: "B401", rack: "A1", expiry: "2026-12-10", stock: 120, mrp: 30.5, ptr: 22.0, marginPct: 28 },
  { id: "i2", brand: "Pan-D", salt: "Pantoprazole + Domperidone", batch: "B389", rack: "A2", expiry: "2026-10-15", stock: 80, mrp: 154.0, ptr: 112.0, marginPct: 27 },
  { id: "i3", brand: "Telma 40", salt: "Telmisartan 40mg", batch: "B377", rack: "B1", expiry: "2027-01-20", stock: 60, mrp: 190.0, ptr: 138.0, marginPct: 27 },
  { id: "i4", brand: "Augmentin 625 Duo", salt: "Amoxycillin + Clavulanate 625", batch: "B402", rack: "B2", expiry: "2026-10-01", stock: 0, mrp: 223.0, ptr: 165.0, marginPct: 26 },
  { id: "i5", brand: "Moxikind-CV 625", salt: "Amoxycillin + Clavulanate 625", batch: "B410", rack: "B3", expiry: "2026-12-05", stock: 35, mrp: 209.0, ptr: 154.0, marginPct: 26 },
  { id: "i6", brand: "Clavam 625", salt: "Amoxycillin + Clavulanate 625", batch: "B415", rack: "B4", expiry: "2026-12-20", stock: 28, mrp: 219.0, ptr: 160.0, marginPct: 27 },
  { id: "i7", brand: "Glycomet-GP 2", salt: "Glimepiride + Metformin", batch: "B360", rack: "C1", expiry: "2026-12-08", stock: 3, mrp: 165.0, ptr: 120.0, marginPct: 27 },
  { id: "i8", brand: "Allegra 120", salt: "Fexofenadine 120mg", batch: "B395", rack: "C2", expiry: "2027-02-10", stock: 2, mrp: 218.0, ptr: 160.0, marginPct: 26 },
  { id: "i9", brand: "Shelcal 500", salt: "Calcium + Vitamin D3", batch: "B388", rack: "C3", expiry: "2026-12-12", stock: 1, mrp: 132.0, ptr: 96.0, marginPct: 27 },
  { id: "i10", brand: "Ecosprin 75", salt: "Aspirin 75mg", batch: "B370", rack: "D1", expiry: "2026-12-15", stock: 90, mrp: 6.5, ptr: 4.8, marginPct: 26 },
];

const seedRefills: Refill[] = [
  { id: "r1", patientName: "Ramesh Kumar", medicine: "Telma 40 (30 tabs)", lastRefill: "2026-05-05", dueInDays: 0, status: "Pending" },
  { id: "r2", patientName: "Sita Verma", medicine: "Glycomet-GP 2 (15 tabs)", lastRefill: "2026-05-02", dueInDays: 1, status: "Pending" },
  { id: "r3", patientName: "Anil Shah", medicine: "Ecosprin 75 (30 tabs)", lastRefill: "2026-04-28", dueInDays: 2, status: "Sent" },
];

const seedDeliveries: Delivery[] = [
  { id: "d1", orderId: "ORD-1001", customerName: "Neha Patil", address: "Mulund West", status: "Received" },
  { id: "d2", orderId: "ORD-1002", customerName: "Vikas Rao", address: "Bhandup", status: "Packed" },
  { id: "d3", orderId: "ORD-1003", customerName: "Pooja Mehta", address: "Nahur", status: "Out for Delivery" },
];

const seedCredit: CreditEntry[] = [
  { id: "u1", customerName: "Kiran Stores", area: "Mulund", amount: 4200, lastTxn: "2026-05-08" },
  { id: "u2", customerName: "Rahul (Walk-in)", area: "Collector Colony", amount: 1800, lastTxn: "2026-05-07" },
  { id: "u3", customerName: "Sunita Medical Req.", area: "Nahur", amount: 5200, lastTxn: "2026-05-06" },
];

function makeSeedBills(): Bill[] {
  const today = new Date().toISOString().slice(0, 10);
  const lines: BillLine[] = [
    { itemId: "i1", brand: "Dolo 650mg", salt: "Paracetamol 650mg", batch: "B401", qty: 2, mrp: 30.5, cgstPct: 6, sgstPct: 6, lineTotal: 61 },
  ];
  const bills: Bill[] = [];
  for (let i = 0; i < 142; i++) {
    const total = 320 + (i % 7) * 45;
    bills.push({
      id: `SEED-${i + 1}`,
      createdAt: `${today}T${String(8 + (i % 12)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}:00.000Z`,
      lines,
      subtotal: total / 1.12,
      gstTotal: total - total / 1.12,
      total,
      paymentMode: i % 3 === 0 ? "Cash" : i % 3 === 1 ? "UPI" : "Credit",
      customerName: i % 5 === 0 ? "Walk-in" : undefined,
    });
  }
  return bills;
}

const defaultState: AppState = {
  storeProfiles,
  selectedStoreId: "wf-mulund",
  isOnline: true,
  inventory: seedInventory,
  bills: makeSeedBills(),
  pendingQueue: [],
  refills: seedRefills,
  deliveries: seedDeliveries,
  credit: seedCredit,
};

const AppContext = createContext<AppContextValue | null>(null);

function loadState(): AppState {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as any;
    return {
      ...defaultState,
      ...parsed,
      storeProfiles,
      credit: parsed.credit ?? parsed.udhaar ?? defaultState.credit,
    };
  } catch {
    return defaultState;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [importStaging, setImportStaging] = useState<ImportRow[]>([]);

  useEffect(() => {
    setState(loadState());
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const selectedStore = useMemo(
    () => storeProfiles.find((s) => s.id === state.selectedStoreId) ?? storeProfiles[0],
    [state.selectedStoreId]
  );

  const value: AppContextValue = {
    ...state,
    importStaging,
    setImportStaging,
    selectedStore,
    setSelectedStoreId: (id) => setState((p) => ({ ...p, selectedStoreId: id })),
    setIsOnline: (v) =>
      setState((p) => {
        if (v) {
          // going online flush queue
          const flushed = [...p.bills, ...p.pendingQueue];
          return { ...p, isOnline: true, bills: flushed, pendingQueue: [] };
        }
        return { ...p, isOnline: false };
      }),
    addBill: (bill) =>
      setState((p) => {
        // deduct inventory
        const inv = p.inventory.map((it) => {
          const line = bill.lines.find((l) => l.itemId === it.id);
          if (!line) return it;
          return { ...it, stock: Math.max(0, it.stock - line.qty) };
        });
        if (!p.isOnline) {
          return { ...p, inventory: inv, pendingQueue: [...p.pendingQueue, bill] };
        }
        return { ...p, inventory: inv, bills: [...p.bills, bill] };
      }),
    addInventoryBatch: (items) =>
      setState((p) => ({ ...p, inventory: [...p.inventory, ...items] })),
    addInventoryItem: (item) =>
      setState((p) => ({
        ...p,
        inventory: [
          ...p.inventory,
          {
            id: `m-${Date.now()}`,
            ptr: item.ptr ?? Math.round(item.mrp * 0.72),
            marginPct: item.marginPct ?? 28,
            ...item,
          },
        ],
      })),
    markRefillSent: (id) =>
      setState((p) => ({
        ...p,
        refills: p.refills.map((r) => (r.id === id ? { ...r, status: "Sent" } : r)),
      })),
    updateDeliveryStatus: (id, status) =>
      setState((p) => ({
        ...p,
        deliveries: p.deliveries.map((d) => (d.id === id ? { ...d, status } : d)),
      })),
    recordCreditPayment: (id, amount) =>
      setState((p) => ({
        ...p,
        credit: p.credit
          .map((u) => (u.id === id ? { ...u, amount: Math.max(0, u.amount - amount), lastTxn: new Date().toISOString().slice(0, 10) } : u))
          .filter((u) => u.amount > 0),
      })),
    resetDemoData: () => {
      setState({ ...defaultState, storeProfiles });
      setImportStaging([]);
      if (typeof window !== "undefined") localStorage.removeItem(STORAGE_KEY);
    },
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
