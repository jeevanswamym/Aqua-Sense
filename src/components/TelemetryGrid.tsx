"use client";

import { TelemetryCard, cardFor } from "@/components/TelemetryCard";
import type { TelemetryReading } from "@/types";

export function TelemetryGrid({ reading }: { reading: TelemetryReading | null }) {
  const cards = [
    cardFor(reading, "chl_corrected", "Chlorophyll-a", "µg/L"),
    cardFor(reading, "chl_percentage", "Chlorophyll %", "%", { isChlPct: true }),
    cardFor(reading, "temp_c", "Water Temp", "°C"),
    cardFor(reading, "turbidity_ntu", "Turbidity", "NTU"),
  ];

  return cards.map((c, i) => <TelemetryCard key={i} {...c} />);
}