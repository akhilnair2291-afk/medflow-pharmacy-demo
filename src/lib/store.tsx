"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  StoreProfile,
  StoreId,
  StoreDataset,
  InventoryItem,
  Bill,
  BillLine,
  Refill,
  Delivery,
  CreditEntry,
  ImportRow,
} from "./types";
import { generateMedicineCode } from "./utils";

const STORAGE_KEY = "medflow_demo_state_v2";

export const storeProfiles: StoreProfile[] = [
  { id: "wellness-forever", name: "Wellness Forever — Mulund", subtitle: "300+ bills/day • 24/7 Flagship Chain" },
  { id: "united-pharmacy", name: "United Pharmacy", subtitle: "300+ bills/day • High-Rush Clinic Hub" },
  { id: "zeno-health", name: "Zeno Health", subtitle: "150–300 bills/day • Generic & Chronic Value Hub" },
  { id: "green-medical", name: "Green Medical — Collector Colony", subtitle: "50–150 bills/day • Neighborhood Retail" },
  { id: "regal-medical", name: "Regal Medical", subtitle: "150–300 bills/day • Family & Pediatric Counter" },
  { id: "golden-chemist", name: "Golden Chemist", subtitle: "50–150 bills/day • Traditional Retail Counter" },
];

const storeIds: StoreId[] = [
  "wellness-forever",
  "united-pharmacy",
  "zeno-health",
  "green-medical",
  "regal-medical",
  "golden-chemist",
];

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

const DEMO_TODAY = "2026-05-09";

function makeSeedBills(baseCount: number, storeTag: string): Bill[] {
  const today = DEMO_TODAY;
  const lines: BillLine[] = [
    { itemId: "i1", brand: "Dolo 650mg", salt: "Paracetamol 650mg", batch: "B401", qty: 2, mrp: 30.5, cgstPct: 6, sgstPct: 6, lineTotal: 61 },
  ];
  const bills: Bill[] = [];
  const n = Math.min(baseCount, 60);
  for (let i = 0; i < n; i++) {
    const total = 320 + (i % 7) * 55;
    bills.push({
      id: `SEED-${storeTag}-${i + 1}`,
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

function ensureCodes(items: InventoryItem[]): InventoryItem[] {
  const seen: string[] = [];
  return items.map((it) => {
    if (it.code && it.code.trim()) { seen.push(it.code); return it; }
    const c = generateMedicineCode(it.brand || it.salt || "MED", seen);
    seen.push(c);
    return { ...it, code: c };
  });
}

function buildDefaultDatasets(): Record<StoreId, StoreDataset> {
  return {
    "wellness-forever": {
      inventory: ensureCodes([
        { id: "i1", code: "", brand: "Dolo 650mg", salt: "Paracetamol 650mg", batch: "WF-B401", rack: "A1", expiry: "2026-12-10", stock: 220, mrp: 30.5, ptr: 22.0, marginPct: 28 },
        { id: "i2", code: "", brand: "Pan-D", salt: "Pantoprazole + Domperidone", batch: "WF-B389", rack: "A2", expiry: "2026-10-15", stock: 0, mrp: 154.0, ptr: 112.0, marginPct: 27 },
        { id: "i10a", code: "", brand: "Pantocid-D", salt: "Pantoprazole + Domperidone", batch: "WF-PD1", rack: "A3", expiry: "2027-01-05", stock: 180, mrp: 149.0, ptr: 108.0, marginPct: 27 },
        { id: "i10b", code: "", brand: "Pan-40", salt: "Pantoprazole 40mg", batch: "WF-P40", rack: "A4", expiry: "2027-02-10", stock: 200, mrp: 52.0, ptr: 38.0, marginPct: 27 },
        { id: "i3", code: "", brand: "Telma 40", salt: "Telmisartan 40mg", batch: "WF-B377", rack: "B1", expiry: "2027-01-20", stock: 160, mrp: 190.0, ptr: 138.0, marginPct: 27 },
        { id: "i4", code: "", brand: "Augmentin 625 Duo", salt: "Amoxycillin + Clavulanate 625", batch: "WF-B402", rack: "B2", expiry: "2026-10-01", stock: 150, mrp: 223.0, ptr: 165.0, marginPct: 26 },
        { id: "i7", code: "", brand: "Glycomet-GP 2", salt: "Glimepiride + Metformin", batch: "WF-B360", rack: "C1", expiry: "2026-12-08", stock: 140, mrp: 165.0, ptr: 120.0, marginPct: 27 },
        { id: "i8", code: "", brand: "Allegra 120", salt: "Fexofenadine 120mg", batch: "WF-B395", rack: "C2", expiry: "2027-02-10", stock: 170, mrp: 218.0, ptr: 160.0, marginPct: 26 },
        { id: "i9", code: "", brand: "Shelcal 500", salt: "Calcium + Vitamin D3", batch: "WF-B388", rack: "C3", expiry: "2026-12-12", stock: 190, mrp: 132.0, ptr: 96.0, marginPct: 27 },
        { id: "i10", code: "", brand: "Ecosprin 75", salt: "Aspirin 75mg", batch: "WF-B370", rack: "D1", expiry: "2026-12-15", stock: 250, mrp: 6.5, ptr: 4.8, marginPct: 26 },
      ]),
      bills: makeSeedBills(55, "WF"),
      pendingQueue: [],
      refills: [
        { id: "wf-r1", patientName: "Ramesh Kumar", medicine: "Telma 40 (30 tabs)", lastRefill: "2026-05-05", dueInDays: 0, status: "Pending" },
        { id: "wf-r2", patientName: "Sita Verma", medicine: "Glycomet-GP 2 (15 tabs)", lastRefill: "2026-05-02", dueInDays: 1, status: "Pending" },
        { id: "wf-r3", patientName: "Anil Shah", medicine: "Ecosprin 75 (30 tabs)", lastRefill: "2026-04-28", dueInDays: 2, status: "Sent" },
        { id: "wf-r4", patientName: "Meera Iyer", medicine: "Pan-D (10 tabs)", lastRefill: "2026-05-01", dueInDays: 3, status: "Pending" },
      ],
      deliveries: [
        { id: "wf-d1", orderId: "ORD-WF-1001", customerName: "Neha Patil", address: "Mulund West", status: "Received" },
        { id: "wf-d2", orderId: "ORD-WF-1002", customerName: "Vikas Rao", address: "Bhandup", status: "Packed" },
        { id: "wf-d3", orderId: "ORD-WF-1003", customerName: "Pooja Mehta", address: "Nahur", status: "Out for Delivery" },
        { id: "wf-d4", orderId: "ORD-WF-1004", customerName: "Amit Joshi", address: "Mulund East", status: "Received" },
      ],
      credit: [
        { id: "wf-u1", customerName: "Kiran Stores", area: "Mulund", amount: 8200, lastTxn: "2026-05-08" },
        { id: "wf-u2", customerName: "Rahul (Walk-in)", area: "Mulund", amount: 3200, lastTxn: "2026-05-07" },
        { id: "wf-u3", customerName: "Sunita Medical Req.", area: "Nahur", amount: 7000, lastTxn: "2026-05-06" },
      ],
      importStaging: [],
    },
    "united-pharmacy": {
      inventory: ensureCodes([
        { id: "i1", code: "", brand: "Dolo 650mg", salt: "Paracetamol 650mg", batch: "UP-B401", rack: "A1", expiry: "2026-12-10", stock: 90, mrp: 30.5, ptr: 22.0, marginPct: 28 },
        { id: "i2", code: "", brand: "Pan-D", salt: "Pantoprazole + Domperidone", batch: "UP-B389", rack: "A2", expiry: "2026-10-15", stock: 70, mrp: 154.0, ptr: 112.0, marginPct: 27 },
        { id: "i3", code: "", brand: "Telma 40", salt: "Telmisartan 40mg", batch: "UP-B377", rack: "B1", expiry: "2027-01-20", stock: 55, mrp: 190.0, ptr: 138.0, marginPct: 27 },
        { id: "i4", code: "", brand: "Augmentin 625 Duo", salt: "Amoxycillin + Clavulanate 625", batch: "UP-B402", rack: "B2", expiry: "2026-10-01", stock: 0, mrp: 223.0, ptr: 165.0, marginPct: 26 },
        { id: "i5", code: "", brand: "Moxikind-CV 625", salt: "Amoxycillin + Clavulanate 625", batch: "UP-B410", rack: "B3", expiry: "2026-12-05", stock: 45, mrp: 209.0, ptr: 154.0, marginPct: 26 },
        { id: "i6", code: "", brand: "Clavam 625", salt: "Amoxycillin + Clavulanate 625", batch: "UP-B415", rack: "B4", expiry: "2026-12-20", stock: 38, mrp: 219.0, ptr: 160.0, marginPct: 27 },
        { id: "i7", code: "", brand: "Glycomet-GP 2", salt: "Glimepiride + Metformin", batch: "UP-B360", rack: "C1", expiry: "2026-12-08", stock: 40, mrp: 165.0, ptr: 120.0, marginPct: 27 },
        { id: "i8", code: "", brand: "Allegra 120", salt: "Fexofenadine 120mg", batch: "UP-B395", rack: "C2", expiry: "2027-02-10", stock: 30, mrp: 218.0, ptr: 160.0, marginPct: 26 },
        { id: "i9", code: "", brand: "Shelcal 500", salt: "Calcium + Vitamin D3", batch: "UP-B388", rack: "C3", expiry: "2026-12-12", stock: 50, mrp: 132.0, ptr: 96.0, marginPct: 27 },
        { id: "i10", code: "", brand: "Ecosprin 75", salt: "Aspirin 75mg", batch: "UP-B370", rack: "D1", expiry: "2026-12-15", stock: 85, mrp: 6.5, ptr: 4.8, marginPct: 26 },
      ]),
      bills: makeSeedBills(45, "UP"),
      pendingQueue: [],
      refills: [
        { id: "up-r1", patientName: "Kavita Nair", medicine: "Augmentin 625 (6 tabs)", lastRefill: "2026-05-06", dueInDays: 0, status: "Pending" },
        { id: "up-r2", patientName: "Rohit Singh", medicine: "Telma 40 (30 tabs)", lastRefill: "2026-05-03", dueInDays: 1, status: "Pending" },
        { id: "up-r3", patientName: "Farhan Ali", medicine: "Allegra 120 (10 tabs)", lastRefill: "2026-04-29", dueInDays: 2, status: "Sent" },
      ],
      deliveries: [
        { id: "up-d1", orderId: "ORD-UP-2001", customerName: "Dr. Patel Clinic", address: "Near City Hospital", status: "Received" },
        { id: "up-d2", orderId: "ORD-UP-2002", customerName: "Suresh M.", address: "Main Road", status: "Packed" },
        { id: "up-d3", orderId: "ORD-UP-2003", customerName: "Lata K.", address: "Station Road", status: "Out for Delivery" },
      ],
      credit: [
        { id: "up-u1", customerName: "Clinic Counter", area: "Central", amount: 5200, lastTxn: "2026-05-08" },
        { id: "up-u2", customerName: "Walk-in Credit", area: "Market", amount: 2800, lastTxn: "2026-05-07" },
        { id: "up-u3", customerName: "Nurse Home", area: "East", amount: 3200, lastTxn: "2026-05-06" },
      ],
      importStaging: [],
    },
    "zeno-health": {
      inventory: ensureCodes([
        { id: "i1", code: "", brand: "Dolo 650mg", salt: "Paracetamol 650mg", batch: "ZH-B401", rack: "A1", expiry: "2026-12-10", stock: 120, mrp: 30.5, ptr: 22.0, marginPct: 28 },
        { id: "i2", code: "", brand: "Pan-D", salt: "Pantoprazole + Domperidone", batch: "ZH-B389", rack: "A2", expiry: "2026-10-15", stock: 90, mrp: 154.0, ptr: 112.0, marginPct: 27 },
        { id: "i3", code: "", brand: "Telma 40", salt: "Telmisartan 40mg", batch: "ZH-B377", rack: "B1", expiry: "2027-01-20", stock: 0, mrp: 190.0, ptr: 138.0, marginPct: 27 },
        { id: "i3a", code: "", brand: "Telmikind 40", salt: "Telmisartan 40mg", batch: "ZH-TK40", rack: "B2", expiry: "2027-03-01", stock: 110, mrp: 85.0, ptr: 62.0, marginPct: 28 },
        { id: "i3b", code: "", brand: "Tazloc 40", salt: "Telmisartan 40mg", batch: "ZH-TZ40", rack: "B3", expiry: "2027-04-15", stock: 95, mrp: 92.0, ptr: 66.0, marginPct: 28 },
        { id: "i7", code: "", brand: "Glycomet-GP 2", salt: "Glimepiride + Metformin", batch: "ZH-B360", rack: "C1", expiry: "2026-12-08", stock: 130, mrp: 165.0, ptr: 120.0, marginPct: 27 },
        { id: "i8", code: "", brand: "Allegra 120", salt: "Fexofenadine 120mg", batch: "ZH-B395", rack: "C2", expiry: "2027-02-10", stock: 60, mrp: 218.0, ptr: 160.0, marginPct: 26 },
        { id: "i9", code: "", brand: "Shelcal 500", salt: "Calcium + Vitamin D3", batch: "ZH-B388", rack: "C3", expiry: "2026-12-12", stock: 100, mrp: 132.0, ptr: 96.0, marginPct: 27 },
        { id: "i10", code: "", brand: "Ecosprin 75", salt: "Aspirin 75mg", batch: "ZH-B370", rack: "D1", expiry: "2026-12-15", stock: 140, mrp: 6.5, ptr: 4.8, marginPct: 26 },
      ]),
      bills: makeSeedBills(40, "ZH"),
      pendingQueue: [],
      refills: [
        { id: "zh-r1", patientName: "Prakash Rao", medicine: "Telma 40 (30 tabs)", lastRefill: "2026-05-04", dueInDays: 0, status: "Pending" },
        { id: "zh-r2", patientName: "Lakshmi P.", medicine: "Glycomet-GP 2 (15 tabs)", lastRefill: "2026-05-01", dueInDays: 1, status: "Pending" },
        { id: "zh-r3", patientName: "Mohit Jain", medicine: "Ecosprin 75 (30 tabs)", lastRefill: "2026-04-30", dueInDays: 2, status: "Sent" },
        { id: "zh-r4", patientName: "Anita Desai", medicine: "Telmikind 40 (30 tabs)", lastRefill: "2026-05-05", dueInDays: 0, status: "Pending" },
        { id: "zh-r5", patientName: "Suresh Babu", medicine: "Shelcal 500 (15 tabs)", lastRefill: "2026-05-02", dueInDays: 3, status: "Pending" },
      ],
      deliveries: [
        { id: "zh-d1", orderId: "ORD-ZH-3001", customerName: "Home Care", address: "Sector 5", status: "Received" },
        { id: "zh-d2", orderId: "ORD-ZH-3002", customerName: "Diabetes Club", address: "Sector 2", status: "Packed" },
        { id: "zh-d3", orderId: "ORD-ZH-3003", customerName: "Senior Home", address: "Sector 7", status: "Delivered" },
      ],
      credit: [
        { id: "zh-u1", customerName: "Chronic Plan A", area: "Sector 5", amount: 2850, lastTxn: "2026-05-08" },
        { id: "zh-u2", customerName: "Family Pack", area: "Sector 2", amount: 2000, lastTxn: "2026-05-07" },
        { id: "zh-u3", customerName: "Elder Care", area: "Sector 7", amount: 2000, lastTxn: "2026-05-06" },
      ],
      importStaging: [],
    },
    "green-medical": {
      inventory: ensureCodes([
        { id: "i1", code: "", brand: "Dolo 650mg", salt: "Paracetamol 650mg", batch: "GM-B401", rack: "A1", expiry: "2026-12-10", stock: 45, mrp: 30.5, ptr: 22.0, marginPct: 28 },
        { id: "i2", code: "", brand: "Pan-D", salt: "Pantoprazole + Domperidone", batch: "GM-B389", rack: "A2", expiry: "2026-10-15", stock: 30, mrp: 154.0, ptr: 112.0, marginPct: 27 },
        { id: "i3", code: "", brand: "Telma 40", salt: "Telmisartan 40mg", batch: "GM-B377", rack: "B1", expiry: "2027-01-20", stock: 25, mrp: 190.0, ptr: 138.0, marginPct: 27 },
        { id: "i7", code: "", brand: "Glycomet-GP 2", salt: "Glimepiride + Metformin", batch: "GM-B360", rack: "C1", expiry: "2026-12-08", stock: 0, mrp: 165.0, ptr: 120.0, marginPct: 27 },
        { id: "i7a", code: "", brand: "Gluconorm-G2", salt: "Glimepiride + Metformin", batch: "GM-GN2", rack: "C2", expiry: "2027-01-10", stock: 40, mrp: 158.0, ptr: 115.0, marginPct: 27 },
        { id: "i8", code: "", brand: "Allegra 120", salt: "Fexofenadine 120mg", batch: "GM-B395", rack: "D1", expiry: "2027-02-10", stock: 20, mrp: 218.0, ptr: 160.0, marginPct: 26 },
        { id: "i9", code: "", brand: "Shelcal 500", salt: "Calcium + Vitamin D3", batch: "GM-B388", rack: "D2", expiry: "2026-12-12", stock: 35, mrp: 132.0, ptr: 96.0, marginPct: 27 },
        { id: "i10", code: "", brand: "Ecosprin 75", salt: "Aspirin 75mg", batch: "GM-B370", rack: "E1", expiry: "2026-12-15", stock: 60, mrp: 6.5, ptr: 4.8, marginPct: 26 },
      ]),
      bills: makeSeedBills(30, "GM"),
      pendingQueue: [],
      refills: [
        { id: "gm-r1", patientName: "Uncle Rao", medicine: "Glycomet-GP 2 (15 tabs)", lastRefill: "2026-05-03", dueInDays: 0, status: "Pending" },
        { id: "gm-r2", patientName: "Mrs. Fernandes", medicine: "Telma 40 (30 tabs)", lastRefill: "2026-05-01", dueInDays: 2, status: "Pending" },
        { id: "gm-r3", patientName: "Raju K.", medicine: "Ecosprin 75 (30 tabs)", lastRefill: "2026-04-27", dueInDays: 4, status: "Sent" },
      ],
      deliveries: [
        { id: "gm-d1", orderId: "ORD-GM-4001", customerName: "Colony A", address: "Collector Colony", status: "Packed" },
        { id: "gm-d2", orderId: "ORD-GM-4002", customerName: "Colony B", address: "Nearby Lane", status: "Out for Delivery" },
      ],
      credit: [
        { id: "gm-u1", customerName: "Monthly Credit 1", area: "Colony", amount: 6200, lastTxn: "2026-05-08" },
        { id: "gm-u2", customerName: "Monthly Credit 2", area: "Colony", amount: 4800, lastTxn: "2026-05-07" },
        { id: "gm-u3", customerName: "Walk-in UD", area: "Colony", amount: 3900, lastTxn: "2026-05-06" },
      ],
      importStaging: [],
    },
    "regal-medical": {
      inventory: ensureCodes([
        { id: "i1", code: "", brand: "Dolo 650mg", salt: "Paracetamol 650mg", batch: "RM-B401", rack: "A1", expiry: "2026-12-10", stock: 80, mrp: 30.5, ptr: 22.0, marginPct: 28 },
        { id: "i2", code: "", brand: "Pan-D", salt: "Pantoprazole + Domperidone", batch: "RM-B389", rack: "A2", expiry: "2026-10-15", stock: 60, mrp: 154.0, ptr: 112.0, marginPct: 27 },
        { id: "i3", code: "", brand: "Telma 40", salt: "Telmisartan 40mg", batch: "RM-B377", rack: "B1", expiry: "2027-01-20", stock: 50, mrp: 190.0, ptr: 138.0, marginPct: 27 },
        { id: "i8", code: "", brand: "Allegra 120", salt: "Fexofenadine 120mg", batch: "RM-B395", rack: "C2", expiry: "2027-02-10", stock: 0, mrp: 218.0, ptr: 160.0, marginPct: 26 },
        { id: "i8a", code: "", brand: "Fexova 120", salt: "Fexofenadine 120mg", batch: "RM-FX120", rack: "C3", expiry: "2027-03-15", stock: 55, mrp: 195.0, ptr: 142.0, marginPct: 27 },
        { id: "i7", code: "", brand: "Glycomet-GP 2", salt: "Glimepiride + Metformin", batch: "RM-B360", rack: "D1", expiry: "2026-12-08", stock: 45, mrp: 165.0, ptr: 120.0, marginPct: 27 },
        { id: "i9", code: "", brand: "Shelcal 500", salt: "Calcium + Vitamin D3", batch: "RM-B388", rack: "D2", expiry: "2026-12-12", stock: 65, mrp: 132.0, ptr: 96.0, marginPct: 27 },
        { id: "i10", code: "", brand: "Ecosprin 75", salt: "Aspirin 75mg", batch: "RM-B370", rack: "E1", expiry: "2026-12-15", stock: 70, mrp: 6.5, ptr: 4.8, marginPct: 26 },
      ]),
      bills: makeSeedBills(38, "RM"),
      pendingQueue: [],
      refills: [
        { id: "rm-r1", patientName: "Pediatric Care", medicine: "Shelcal 500 (15 tabs)", lastRefill: "2026-05-04", dueInDays: 1, status: "Pending" },
        { id: "rm-r2", patientName: "Elder Family", medicine: "Telma 40 (30 tabs)", lastRefill: "2026-05-02", dueInDays: 2, status: "Sent" },
      ],
      deliveries: [
        { id: "rm-d1", orderId: "ORD-RM-5001", customerName: "Family A", address: "Regal Road", status: "Received" },
        { id: "rm-d2", orderId: "ORD-RM-5002", customerName: "Family B", address: "School Lane", status: "Packed" },
        { id: "rm-d3", orderId: "ORD-RM-5003", customerName: "Clinic Drop", address: "Main St", status: "Out for Delivery" },
      ],
      credit: [
        { id: "rm-u1", customerName: "Family Credit", area: "Regal", amount: 4200, lastTxn: "2026-05-08" },
        { id: "rm-u2", customerName: "Pediatric Adv", area: "Regal", amount: 2800, lastTxn: "2026-05-07" },
        { id: "rm-u3", customerName: "Elder Support", area: "Regal", amount: 2400, lastTxn: "2026-05-06" },
      ],
      importStaging: [],
    },
    "golden-chemist": {
      inventory: ensureCodes([
        { id: "i1", code: "", brand: "Dolo 650mg", salt: "Paracetamol 650mg", batch: "GC-B401", rack: "A1", expiry: "2026-12-10", stock: 40, mrp: 30.5, ptr: 22.0, marginPct: 28 },
        { id: "i2", code: "", brand: "Pan-D", salt: "Pantoprazole + Domperidone", batch: "GC-B389", rack: "A2", expiry: "2026-10-15", stock: 25, mrp: 154.0, ptr: 112.0, marginPct: 27 },
        { id: "i9", code: "", brand: "Shelcal 500", salt: "Calcium + Vitamin D3", batch: "GC-B388", rack: "C3", expiry: "2026-12-12", stock: 0, mrp: 132.0, ptr: 96.0, marginPct: 27 },
        { id: "i9a", code: "", brand: "Gemcal", salt: "Calcium + Vitamin D3", batch: "GC-GMC", rack: "C4", expiry: "2027-02-01", stock: 35, mrp: 145.0, ptr: 105.0, marginPct: 27 },
        { id: "i9b", code: "", brand: "Cipcal 500", salt: "Calcium + Vitamin D3", batch: "GC-CIP", rack: "C5", expiry: "2027-01-20", stock: 30, mrp: 128.0, ptr: 92.0, marginPct: 28 },
        { id: "i10", code: "", brand: "Ecosprin 75", salt: "Aspirin 75mg", batch: "GC-B370", rack: "D1", expiry: "2026-12-15", stock: 55, mrp: 6.5, ptr: 4.8, marginPct: 26 },
        { id: "i3", code: "", brand: "Telma 40", salt: "Telmisartan 40mg", batch: "GC-B377", rack: "B1", expiry: "2027-01-20", stock: 20, mrp: 190.0, ptr: 138.0, marginPct: 27 },
      ]),
      bills: makeSeedBills(25, "GC"),
      pendingQueue: [],
      refills: [
        { id: "gc-r1", patientName: "Old Customer", medicine: "Shelcal 500 (15 tabs)", lastRefill: "2026-05-05", dueInDays: 0, status: "Pending" },
        { id: "gc-r2", patientName: "Regular BP", medicine: "Telma 40 (30 tabs)", lastRefill: "2026-05-03", dueInDays: 1, status: "Sent" },
      ],
      deliveries: [
        { id: "gc-d1", orderId: "ORD-GC-6001", customerName: "Local Shop", address: "Main Bazar", status: "Received" },
        { id: "gc-d2", orderId: "ORD-GC-6002", customerName: "Elder Home", address: "Old Street", status: "Packed" },
      ],
      credit: [
        { id: "gc-u1", customerName: "Register Credit A", area: "Bazar", amount: 7200, lastTxn: "2026-05-08" },
        { id: "gc-u2", customerName: "Register Credit B", area: "Bazar", amount: 5000, lastTxn: "2026-05-07" },
        { id: "gc-u3", customerName: "Tally Pending", area: "Bazar", amount: 4000, lastTxn: "2026-05-06" },
      ],
      importStaging: [],
    },
  };
}

type AppStateV2 = {
  storeProfiles: StoreProfile[];
  selectedStoreId: StoreId | string;
  isOnline: boolean;
  storeDatasets: Record<StoreId, StoreDataset>;
};

type AppContextValue = {
  storeProfiles: StoreProfile[];
  selectedStoreId: string;
  setSelectedStoreId: (id: string) => void;
  selectedStore: StoreProfile;
  isOnline: boolean;
  setIsOnline: (v: boolean) => void;
  pendingQueue: Bill[];
  inventory: InventoryItem[];
  bills: Bill[];
  refills: Refill[];
  deliveries: Delivery[];
  credit: CreditEntry[];
  importStaging: ImportRow[];
  setImportStaging: (rows: ImportRow[]) => void;
  addBill: (bill: Bill) => void;
  addInventoryBatch: (items: InventoryItem[]) => void;
  addInventoryItem: (item: Omit<InventoryItem, "id" | "code" | "ptr" | "marginPct"> & { ptr?: number; marginPct?: number; code?: string }) => void;
  markRefillSent: (id: string) => void;
  updateDeliveryStatus: (id: string, status: Delivery["status"]) => void;
  recordCreditPayment: (id: string, amount: number) => void;
  resetDemoData: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

function buildDefaultState(): AppStateV2 {
  return {
    storeProfiles,
    selectedStoreId: "wellness-forever",
    isOnline: true,
    storeDatasets: buildDefaultDatasets(),
  };
}

function loadState(): AppStateV2 {
  if (typeof window === "undefined") return buildDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppStateV2>;
    const def = buildDefaultState();
    if (!parsed.storeDatasets || typeof parsed.storeDatasets !== "object") return def;
    return {
      ...def,
      ...parsed,
      storeProfiles: def.storeProfiles,
      storeDatasets: { ...def.storeDatasets, ...parsed.storeDatasets } as Record<StoreId, StoreDataset>,
      selectedStoreId: (parsed.selectedStoreId as string) || "wellness-forever",
      isOnline: typeof parsed.isOnline === "boolean" ? parsed.isOnline : true,
    };
  } catch {
    return buildDefaultState();
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppStateV2>(buildDefaultState());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(loadState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  const selectedStoreId = (state.selectedStoreId as StoreId) || "wellness-forever";
  const selectedStore = useMemo(
    () => storeProfiles.find((s) => s.id === selectedStoreId) ?? storeProfiles[0],
    [selectedStoreId]
  );

  const dataset = state.storeDatasets[selectedStoreId] ?? buildDefaultDatasets()[selectedStoreId] ?? buildDefaultDatasets()["wellness-forever"];

  const updateDataset = (updater: (ds: StoreDataset) => StoreDataset) => {
    setState((prev) => {
      const sid = (prev.selectedStoreId as StoreId) || "wellness-forever";
      const cur = prev.storeDatasets[sid] ?? buildDefaultDatasets()[sid];
      return {
        ...prev,
        storeDatasets: {
          ...prev.storeDatasets,
          [sid]: updater(clone(cur)),
        },
      };
    });
  };

  const value: AppContextValue = {
    storeProfiles,
    selectedStoreId,
    selectedStore,
    setSelectedStoreId: (id) => setState((p) => ({ ...p, selectedStoreId: id as StoreId })),
    isOnline: state.isOnline,
    setIsOnline: (v) =>
      setState((p) => {
        if (v) {
          const sid = (p.selectedStoreId as StoreId) || "wellness-forever";
          const cur = p.storeDatasets[sid] ?? buildDefaultDatasets()[sid];
          const flushed = [...cur.bills, ...cur.pendingQueue];
          return {
            ...p,
            isOnline: true,
            storeDatasets: {
              ...p.storeDatasets,
              [sid]: { ...cur, bills: flushed, pendingQueue: [] },
            },
          };
        }
        return { ...p, isOnline: false };
      }),
    pendingQueue: dataset.pendingQueue,
    inventory: dataset.inventory,
    bills: dataset.bills,
    refills: dataset.refills,
    deliveries: dataset.deliveries,
    credit: dataset.credit,
    importStaging: dataset.importStaging,
    setImportStaging: (rows) => updateDataset((ds) => ({ ...ds, importStaging: rows })),
    addBill: (bill) =>
      updateDataset((ds) => {
        const inv = ds.inventory.map((it) => {
          const line = bill.lines.find((l) => l.itemId === it.id);
          if (!line) return it;
          return { ...it, stock: Math.max(0, it.stock - line.qty) };
        });
        const normalized = { ...bill, doctorName: (bill.doctorName && bill.doctorName.trim()) ? bill.doctorName.trim() : "Self / OTC" };
        if (!state.isOnline) {
          return { ...ds, inventory: inv, pendingQueue: [...ds.pendingQueue, normalized] };
        }
        return { ...ds, inventory: inv, bills: [...ds.bills, normalized] };
      }),
    addInventoryBatch: (items) =>
      updateDataset((ds) => {
        const seen = ds.inventory.map((i) => i.code).filter(Boolean);
        const withCodes = items.map((it) => {
          if (it.code && it.code.trim()) { seen.push(it.code); return it; }
          const c = generateMedicineCode(it.brand || it.salt || "MED", seen);
          seen.push(c);
          return { ...it, code: c };
        });
        return { ...ds, inventory: [...ds.inventory, ...withCodes] };
      }),
    addInventoryItem: (item) =>
      updateDataset((ds) => {
        const seen = ds.inventory.map((i) => i.code).filter(Boolean);
        const { code: _omit, ...rest } = item as any;
        const code = generateMedicineCode(item.brand || item.salt || "MED", seen);
        return {
          ...ds,
          inventory: [
            ...ds.inventory,
            {
              id: `m-${Date.now()}`,
              code,
              ptr: item.ptr ?? Math.round(item.mrp * 0.72),
              marginPct: item.marginPct ?? 28,
              ...rest,
            },
          ],
        };
      }),
    markRefillSent: (id) => updateDataset((ds) => ({ ...ds, refills: ds.refills.map((r) => (r.id === id ? { ...r, status: "Sent" } : r)) })),
    updateDeliveryStatus: (id, status) => updateDataset((ds) => ({ ...ds, deliveries: ds.deliveries.map((d) => (d.id === id ? { ...d, status } : d)) })),
    recordCreditPayment: (id, amount) =>
      updateDataset((ds) => ({
        ...ds,
        credit: ds.credit
          .map((u) => (u.id === id ? { ...u, amount: Math.max(0, u.amount - amount), lastTxn: new Date().toISOString().slice(0, 10) } : u))
          .filter((u) => u.amount > 0),
      })),
    resetDemoData: () => {
      setState({ ...buildDefaultState(), storeProfiles });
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
