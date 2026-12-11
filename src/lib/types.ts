export type StoreProfile = {
  id: string;
  name: string;
  subtitle: string;
};

export type StoreId =
  | "wellness-forever"
  | "united-pharmacy"
  | "zeno-health"
  | "green-medical"
  | "regal-medical"
  | "golden-chemist";

export type InventoryItem = {
  id: string;
  code: string;
  brand: string;
  salt: string;
  batch: string;
  rack: string;
  expiry: string; // ISO date
  stock: number;
  mrp: number;
  ptr: number;
  marginPct: number;
  barcode?: string;
  gstPct?: number;
};

export type BillLine = {
  itemId: string;
  brand: string;
  salt: string;
  batch: string;
  qty: number;
  mrp: number;
  cgstPct: number;
  sgstPct: number;
  lineTotal: number;
};

export type Bill = {
  id: string;
  createdAt: string;
  lines: BillLine[];
  subtotal: number;
  gstTotal: number;
  total: number;
  paymentMode: "UPI" | "Cash" | "Credit";
  customerName?: string;
  doctorName?: string;
};

export type Refill = {
  id: string;
  patientName: string;
  medicine: string;
  lastRefill: string;
  dueInDays: number;
  status: "Pending" | "Sent";
};

export type Delivery = {
  id: string;
  orderId: string;
  customerName: string;
  address: string;
  status: "Received" | "Packed" | "Out for Delivery" | "Delivered";
};

export type CreditEntry = {
  id: string;
  customerName: string;
  area: string;
  amount: number;
  lastTxn: string;
};

export type ImportRow = {
  name: string;
  batch: string;
  expiry: string;
  qty: number;
  ptr: number;
  mrp: number;
  marginPct: number;
  code?: string;
};

export type StoreDataset = {
  inventory: InventoryItem[];
  bills: Bill[];
  pendingQueue: Bill[];
  refills: Refill[];
  deliveries: Delivery[];
  credit: CreditEntry[];
  importStaging: ImportRow[];
};
