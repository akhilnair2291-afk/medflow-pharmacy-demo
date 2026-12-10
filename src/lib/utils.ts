import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateMedicineCode(name: string, existingCodes: string[] = []): string {
  const raw = (name || "").toUpperCase();
  const letters = raw.replace(/[^A-Z]/g, "");
  let prefix = letters.slice(0, 4);
  if (prefix.length < 3) prefix = letters.slice(0, 3) || "MED";
  if (prefix.length === 0) prefix = "MED";

  const numMatch = raw.match(/(\d{1,4})/);
  let numPart = "001";
  if (numMatch) {
    const n = numMatch[1];
    if (n.length >= 3) numPart = n.slice(0, 3);
    else numPart = n.padStart(3, "0");
  }

  const base = `${prefix}-${numPart}`;
  if (!existingCodes.includes(base)) return base;

  const letters2 = `${prefix}B`;
  const base2 = `${letters2}-${numPart}`;
  if (!existingCodes.includes(base2)) return base2;

  let i = 2;
  while (i < 100) {
    const suffix = i.toString(36).toUpperCase();
    const cand = `${prefix}-${numPart}${suffix}`;
    if (!existingCodes.includes(cand)) return cand;
    i++;
  }
  return `${prefix}-${numPart}-${Date.now().toString(36).toUpperCase().slice(-4)}`;
}
