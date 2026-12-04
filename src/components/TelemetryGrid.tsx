"use client";

import { TelemetryCard, cardFor } from "@/components/TelemetryCard";
import type { TelemetryReading } from "@/types";

export function TelemetryGrid({ reading }: { reading: TelemetryReading | null }) {
  const cards = [
    cardFor(reading, "ph", "pH Level", ""),
    cardFor(reading, "turbidity_ntu", "Turbidity", "NTU"),
    cardFor(reading, "chl_corrected", "Chlorophyll-a (corr.)", "µg/L"),
    cardFor(reading, "dissolved_oxygen", "Dissolved Oxygen", "mg/L"),
    cardFor(reading, "tds", "TDS", "ppm"),
    cardFor(reading, "temp_c", "Water Temp", "°C"),
    cardFor(reading, "battery_pct", "Battery / Solar", "%"),
  ];

  return cards.map((c, i) => <TelemetryCard key={i} {...c} />);
}