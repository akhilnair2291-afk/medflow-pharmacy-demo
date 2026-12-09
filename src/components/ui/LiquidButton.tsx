"use client";

import React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "glass" | "status" | "danger";

export default function LiquidButton({
  variant = "glass",
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const base =
    "relative inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm transition-[transform,box-shadow,background-color] duration-200 active:scale-[0.98] " +
    "backdrop-blur-md backdrop-saturate-150 border shadow-[0_8px_30px_rgba(0,0,0,0.06)] " +
    "before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-[rgba(255,255,255,0.45)] dark:before:bg-[rgba(255,255,255,0.16)] " +
    "after:content-[''] after:pointer-events-none after:absolute after:inset-0 after:rounded-md after:opacity-0 hover:after:opacity-100 after:transition-opacity after:duration-300 " +
    "after:bg-[linear-gradient(110deg,transparent,rgba(255,255,255,0.25),transparent)]";

  const styles: Record<Variant, string> = {
    primary:
      "border-blue-400/40 bg-blue-600/85 text-white hover:bg-blue-600 dark:bg-blue-500/80 dark:hover:bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.28)]",
    glass:
      "border-[var(--border-hairline)] bg-[var(--glass-bg)] text-[var(--text-primary)] hover:bg-white/60 dark:hover:bg-white/10",
    status:
      "border-blue-500/30 bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 dark:text-blue-400",
    danger:
      "border-rose-300/60 bg-rose-500/15 text-rose-800 hover:bg-rose-500/25 dark:border-rose-300/20 dark:text-rose-200",
  };

  return (
    <button className={cn(base, styles[variant], className)} {...props}>
      {children}
    </button>
  );
}
