import type { ReactNode } from "react";

type Variant = "green" | "red" | "amber" | "slate";

const VARIANTS: Record<Variant, string> = {
  green: "bg-green-50 text-green-700 ring-green-600/20",
  red: "bg-red-50 text-red-700 ring-red-600/20",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  slate: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

interface BadgeProps {
  children: ReactNode;
  variant?: Variant;
}

export default function Badge({ children, variant = "green" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${VARIANTS[variant]}`}
    >
      {children}
    </span>
  );
}