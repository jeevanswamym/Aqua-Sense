"use client";

import { AlertTriangle, CheckCircle2, Wind } from "lucide-react";
import { cn } from "@/components/ui";
import type { TelemetryReading } from "@/types";

export function classifyWater(reading: TelemetryReading | null) {
  const reasons: string[] = [];
  let label = "Healthy Water";
  let variant: "ok" | "alert" | "warn" = "ok";
  let Icon = CheckCircle2;

  const chl = reading?.chl_corrected ?? 0;
  const ph = reading?.ph ?? 7;
  const turb = reading?.turbidity_ntu ?? 0;

  if (chl > 25 && (ph > 8.5 || ph < 6.0)) {
    label = "Algal Bloom Alert";
    variant = "alert";
    Icon = AlertTriangle;
    reasons.push(`Chlorophyll-a ${chl.toFixed(1)} µg/L with pH at ${ph.toFixed(1)}`);
  } else if (turb > 40 && chl < 8) {
    label = "Silt / Sediment Runoff";
    variant = "warn";
    Icon = Wind;
    reasons.push(`Turbidity ${turb.toFixed(1)} NTU with low chlorophyll (${chl.toFixed(1)} µg/L)`);
  } else if (turb > 15) {
    label = "Elevated Turbidity";
    variant = "warn";
    Icon = Wind;
    reasons.push(`Turbidity ${turb.toFixed(1)} NTU above baseline`);
  } else if (chl > 15) {
    label = "Elevated Chlorophyll";
    variant = "warn";
    Icon = Wind;
    reasons.push(`Chlorophyll-a ${chl.toFixed(1)} µg/L above baseline`);
  }

  return { label, variant, reasons, Icon };
}

export function WaterClassifier({ reading }: { reading: TelemetryReading | null }) {
  const { label, variant, reasons, Icon: IconCmp } = classifyWater(reading);

  const variantStyles: Record<string, string> = {
    ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
    warn: "border-amber-500/30 bg-amber-500/10 text-amber-400",
    alert: "border-rose-500/30 bg-rose-500/10 text-rose-400 animate-pulse",
  };

  return (
    <div
      className={cn(
        "rounded-xl border p-4 flex items-center gap-3 shadow-sm",
        "border-slate-800 bg-slate-900/50 text-slate-300",
        variantStyles[variant],
      )}
    >
      <IconCmp className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-slate-100 truncate">{label}</h3>
        {reasons.length ? (
          <p className="text-[10px] text-slate-500 truncate">{reasons.join(" • ")}</p>
        ) : (
          <p className="text-[10px] text-slate-500">All parameters within normal bounds.</p>
        )}
      </div>
    </div>
  );
}