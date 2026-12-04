"use client";

import { cn } from "@/components/ui";
import { statusColor } from "@/lib/thresholds";
import type { ParamStatus } from "@/types";

export function StatusBadge({ status }: { status: ParamStatus }) {
  const label = {
    optimal: "Optimal",
    warning: "Warning",
    critical: "Critical",
    unknown: "—",
  }[status];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-tighter",
        statusColor(status),
      )}
    >
      {label}
    </span>
  );
}