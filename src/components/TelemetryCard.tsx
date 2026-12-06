"use client";

import { Battery, Droplets, Gauge, Thermometer, Wifi } from "lucide-react";
import { cn } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { assess, assessChlPct, PARAM_THRESHOLDS, statusColor } from "@/lib/thresholds";
import type { TelemetryReading } from "@/types";

const ICONS: Record<string, React.ElementType> = {
  chl_corrected: Droplets,
  chl_percentage: Gauge,
  temp_c: Thermometer,
  turbidity_ntu: Droplets,
  tds_ppm: Droplets,
  battery_v: Battery,
  battery_pct: Battery,
};

interface TelemetryCardProps {
  param: keyof typeof PARAM_THRESHOLDS;
  label: string;
  value: number | null;
  status: "optimal" | "warning" | "critical" | "unknown";
  updatedAt: string | null;
  unit?: string;
}

export function TelemetryCard({
  param,
  label,
  value,
  status,
  updatedAt,
  unit,
}: TelemetryCardProps) {
  const Icon = ICONS[param] ?? Wifi;
  const displayValue = value === null || value === undefined ? "—" : value;

  return (
    <div
      className={cn(
        "flex flex-col justify-between h-full rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-sm",
        statusColor(status).replace("/10", "/20"),
      )}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Icon className="h-5 w-5 text-slate-400" aria-hidden="true" />
            <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider truncate min-w-0">
              {label}
            </span>
          </div>
          <StatusBadge status={status} />
        </div>

        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl sm:text-3xl font-bold text-slate-50 tabular-nums tracking-tight">
            {displayValue}
          </span>
          {unit && (
            <span className="text-sm text-slate-400 ml-1 tabular-nums">
              {unit}
            </span>
          )}
        </div>

        {updatedAt ? (
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 uppercase tracking-tighter">
            <Wifi className="h-3 w-3" aria-hidden="true" />
            <span className="tabular-nums">{updatedAt}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Derives status + formatted "last updated" string from the latest reading.
 */
export function cardFor(
  reading: TelemetryReading | null,
  param: keyof typeof PARAM_THRESHOLDS,
  label: string,
  unit: string,
  options?: { isChlPct?: boolean },
): TelemetryCardProps {
  const value = reading
    ? ((reading as unknown as Record<string, unknown>)[param] as number | null)
    : null;
  const status = options?.isChlPct ? assessChlPct(value) : assess(param, value);
  const updatedAt = reading?.created_at
    ? new Date(reading.created_at).toLocaleString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    : null;
  return { param, label, value, status, updatedAt, unit };
}