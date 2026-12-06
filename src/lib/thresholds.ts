import type { ParamStatus, ParticleClassification, ParticleType, ThresholdRule } from "@/types";

export function statusColor(variant: ParamStatus) {
  return {
    optimal: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    warning: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    critical: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    unknown: "bg-slate-500/10 text-slate-500 border-slate-500/20",
  }[variant];
}

export const PARAM_THRESHOLDS: Record<string, ThresholdRule> = {
  chl_corrected: {
    param: "Chlorophyll-a",
    unit: "µg/L",
    optimal: [0, 10],
    warning: [10, 25],
    formatter: (v) => v.toFixed(1),
    precision: 1,
  },
  chl_percentage: {
    param: "Chlorophyll %",
    unit: "%",
    optimal: [0, 25],
    warning: [25, 60],
    formatter: (v) => v.toFixed(0),
    precision: 0,
  },
  turbidity_ntu: {
    param: "Turbidity",
    unit: "NTU",
    optimal: [0, 5],
    warning: [5, 50],
    formatter: (v) => v.toFixed(1),
    precision: 1,
  },
  tds_ppm: {
    param: "TDS",
    unit: "ppm",
    optimal: [0, 300],
    warning: [300, 600],
    formatter: (v) => Math.round(v).toString(),
    precision: 0,
  },
  temp_c: {
    param: "Water Temp",
    unit: "°C",
    optimal: [10, 25],
    warning: [0, 35],
    formatter: (v) => v.toFixed(1),
    precision: 1,
  },
  battery_v: {
    param: "Battery Voltage",
    unit: "V",
    optimal: [3.6, 4.2],
    warning: [3.3, 3.6],
    formatter: (v) => v.toFixed(2),
    precision: 2,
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

/** Chlorophyll percentage status: Optimal < 25%, Moderate 25–60%, Algal Bloom Alert > 60% */
export function assessChlPct(value: number | null): ParamStatus {
  if (value === null || value === undefined) return "unknown";
  if (value < 25) return "optimal";
  if (value <= 60) return "warning";
  return "critical";
}

/**
 * Particle & Water Condition Classifier.
 * Fuses Chlorophyll %, Turbidity (NTU), and TDS (ppm) to classify water state.
 */
export function classifyParticle(
  chlPct: number | null,
  turbidity: number | null,
  tds: number | null,
): ParticleClassification {
  const reasons: string[] = [];
  let type: ParticleType = "clean";
  let label = "Clean / Oligotrophic Water";
  let variant: "ok" | "alert" | "warn" = "ok";

  const chl = chlPct ?? 0;
  const turb = turbidity ?? 0;
  const t = tds ?? 0;

  const highChl = chl > 60;
  const modChl = chl > 25;
  const highTurb = turb > 25;
  const modTurb = turb > 5;
  const highTds = t > 600;

  if (highChl && highTurb) {
    type = "algal_bloom";
    label = "Biological Algal Bloom";
    variant = "alert";
    reasons.push(`Chlorophyll ${chl.toFixed(0)}% with turbidity ${turb.toFixed(1)} NTU`);
  } else if (highTurb && chl < 25) {
    type = "silt_sediment";
    label = "Suspended Silt / Mud Particles";
    variant = "warn";
    reasons.push(`Turbidity ${turb.toFixed(1)} NTU with low chlorophyll ${chl.toFixed(0)}%`);
  } else if (!highTurb && highTds) {
    type = "high_minerals";
    label = "High Dissolved Minerals / Salts";
    variant = "warn";
    reasons.push(`TDS ${Math.round(t)} ppm with low turbidity ${turb.toFixed(1)} NTU`);
  } else if (modChl || modTurb) {
    type = "silt_sediment";
    label = "Elevated Particles";
    variant = "warn";
    if (modChl) reasons.push(`Chlorophyll ${chl.toFixed(0)}% above baseline`);
    if (modTurb) reasons.push(`Turbidity ${turb.toFixed(1)} NTU above baseline`);
  }

  return { type, label, variant, reasons };
}