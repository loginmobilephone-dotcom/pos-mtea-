import type { ReactNode } from "react";

type Tone = "green" | "amber" | "red" | "slate";

const TONES: Record<Tone, { ring: string; icon: string; value: string }> = {
  green: {
    ring: "ring-green-900/10 bg-green-900/5",
    icon: "text-green-900",
    value: "text-slate-900",
  },
  amber: {
    ring: "ring-amber-500/20 bg-amber-50",
    icon: "text-amber-600",
    value: "text-slate-900",
  },
  red: {
    ring: "ring-red-500/20 bg-red-50",
    icon: "text-red-600",
    value: "text-red-700",
  },
  slate: {
    ring: "ring-slate-200 bg-slate-50",
    icon: "text-slate-600",
    value: "text-slate-900",
  },
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
}

export default function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "green",
}: StatCardProps) {
  const t = TONES[tone];
  return (
    <div className="card-surface flex items-start justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </p>
        <p className={`mt-1.5 truncate text-2xl font-bold tracking-tight ${t.value}`}>
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      {icon && (
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ring-1 ${t.ring} ${t.icon}`}
        >
          {icon}
        </div>
      )}
    </div>
  );
}