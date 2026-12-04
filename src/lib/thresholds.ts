import type { ParamStatus, ThresholdRule } from "@/types";

export function statusColor(variant: ParamStatus) {
  return {
    optimal: "bg-emerald-500/10 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800",
    warning: "bg-amber-500/10 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800",
    critical: "bg-rose-500/10 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800",
    unknown: "bg-slate-500/10 text-slate-700 border-slate-200 dark:bg-slate-800/20 dark:text-slate-400 dark:border-slate-700",
  }[variant];
}

export const PARAM_THRESHOLDS: Record<string, ThresholdRule> = {
  ph: {
    param: "pH",
    unit: "",
    optimal: [6.5, 8.5],
    warning: [6.0, 9.0],
    formatter: (v) => v.toFixed(2),
    precision: 2,
  },
  turbidity_ntu: {
    param: "Turbidity",
    unit: "NTU",
    optimal: [0, 5],
    warning: [5, 50],
    formatter: (v) => v.toFixed(1),
    precision: 1,
  },
  chl_corrected: {
    param: "Chlorophyll-a",
    unit: "µg/L",
    optimal: [0, 10],
    warning: [10, 30],
    formatter: (v) => v.toFixed(1),
    precision: 1,
  },
  dissolved_oxygen: {
    param: "Dissolved Oxygen",
    unit: "mg/L",
    optimal: [6, 14],
    warning: [4, 6],
    formatter: (v) => v.toFixed(1),
    precision: 1,
  },
  tds: {
    param: "TDS",
    unit: "ppm",
    optimal: [0, 300],
    warning: [300, 600],
    formatter: (v) => Math.round(v).toString(),
    precision: 0,
  },
  temp_c: {
    param: "Temperature",
    unit: "°C",
    optimal: [10, 25],
    warning: [0, 35],
    formatter: (v) => v.toFixed(1),
    precision: 1,
  },
  battery_pct: {
    param: "Battery",
    unit: "%",
    optimal: [50, 100],
    warning: [20, 50],
    formatter: (v) => v.toFixed(0),
    precision: 0,
  },
} as const;

export function assess(param: keyof typeof PARAM_THRESHOLDS, value: number | null): ParamStatus {
  if (value === null || value === undefined) return "unknown";
  const rule = PARAM_THRESHOLDS[param];
  if (!rule) return "unknown";
  const [oMin, oMax] = rule.optimal;
  const [wMin, wMax] = rule.warning;
  if (value >= oMin && value <= oMax) return "optimal";
  if (value >= wMin && value <= wMax) return "warning";
  return "critical";
}