"use client";

import { AlertTriangle, CheckCircle2, Wind, Droplets } from "lucide-react";
import { cn } from "@/components/ui";
import { classifyParticle } from "@/lib/thresholds";
import type { TelemetryReading } from "@/types";

const ICONS: Record<string, React.ElementType> = {
  clean: CheckCircle2,
  algal_bloom: AlertTriangle,
  silt_sediment: Wind,
  high_minerals: Droplets,
  unknown: Droplets,
};

export function ParticleClassifier({ reading }: { reading: TelemetryReading | null }) {
  const chlPct = reading?.chl_percentage ?? null;
  const turbidity = reading?.turbidity_ntu ?? null;
  const tds = reading?.tds_ppm ?? null;

  const { type, label, variant, reasons } = classifyParticle(chlPct, turbidity, tds);
  const Icon: React.ElementType = ICONS[type];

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
      <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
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